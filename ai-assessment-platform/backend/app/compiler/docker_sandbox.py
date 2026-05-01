import asyncio
import tempfile
from pathlib import Path
from dataclasses import dataclass
from app.compiler.judge0_client import ExecutionResult
from app.compiler.languages import LanguageConfig
from app.core.logging import logger

_DOCKER_IMAGES = {
    "python":     "python:3.11-alpine",
    "cpp":        "gcc:13-alpine",
    "java":       "openjdk:17-alpine",
    "javascript": "node:20-alpine",
}

_COMPILE_CMDS = {
    "python":     "",
    "cpp":        "g++ -O2 -o /sandbox/solution /sandbox/solution.cpp",
    "java":       "javac /sandbox/Solution.java",
    "javascript": "",
}

_RUN_CMDS = {
    "python":     "python /sandbox/solution.py",
    "cpp":        "/sandbox/solution",
    "java":       "java -cp /sandbox Solution",
    "javascript": "node /sandbox/solution.js",
}

_FILE_NAMES = {
    "python":     "solution.py",
    "cpp":        "solution.cpp",
    "java":       "Solution.java",
    "javascript": "solution.js",
}


@dataclass
class _ProcResult:
    returncode: int
    stdout: bytes
    stderr: bytes


class DockerSandbox:
    async def execute(
        self,
        source_code: str,
        stdin: str,
        language: str,
        config: LanguageConfig,
    ) -> ExecutionResult:
        with tempfile.TemporaryDirectory() as tmpdir:
            code_path = Path(tmpdir) / _FILE_NAMES[language]
            code_path.write_text(source_code, encoding="utf-8")

            stdin_path = Path(tmpdir) / "stdin.txt"
            stdin_path.write_text(stdin, encoding="utf-8")

            image = _DOCKER_IMAGES[language]
            compile_cmd = _COMPILE_CMDS[language]
            run_cmd = _RUN_CMDS[language]

            # Compile step (C++ / Java only)
            if compile_cmd:
                result = await self._run_docker(image, compile_cmd, tmpdir, timeout=30)
                if result.returncode != 0:
                    return ExecutionResult(
                        stdout="", stderr="",
                        status="compile_error",
                        execution_time_ms=0, memory_kb=0,
                        compile_error=result.stderr.decode("utf-8", errors="replace"),
                    )

            # Execute step
            full_cmd = f"{run_cmd} < /sandbox/stdin.txt"
            result = await self._run_docker(image, full_cmd, tmpdir, timeout=config.timeout_seconds)

            stdout = result.stdout.decode("utf-8", errors="replace").strip()
            stderr = result.stderr.decode("utf-8", errors="replace").strip()

            if result.returncode == 124:
                status_str = "time_limit"
            elif result.returncode != 0:
                status_str = "runtime_error"
            else:
                status_str = "accepted"

            return ExecutionResult(
                stdout=stdout,
                stderr=stderr,
                status=status_str,
                execution_time_ms=0,
                memory_kb=0,
            )

    async def _run_docker(
        self,
        image: str,
        command: str,
        tmpdir: str,
        timeout: int,
    ) -> _ProcResult:
        docker_cmd = [
            "docker", "run", "--rm",
            "--network=none",
            "--memory=256m",
            "--cpus=0.5",
            "--read-only",
            "--tmpfs=/tmp:size=10m",
            f"--volume={tmpdir}:/sandbox",
            "--ulimit=nofile=64:64",
            "--security-opt=no-new-privileges",
            image,
            "sh", "-c", f"timeout {timeout} {command}",
        ]

        try:
            proc = await asyncio.create_subprocess_exec(
                *docker_cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            stdout, stderr = await asyncio.wait_for(
                proc.communicate(),
                timeout=timeout + 5,
            )
            return _ProcResult(
                returncode=proc.returncode or 0,
                stdout=stdout,
                stderr=stderr,
            )
        except asyncio.TimeoutError:
            logger.warning("Docker execution hard timeout — killing container")
            try:
                proc.kill()
            except Exception:
                pass
            return _ProcResult(returncode=124, stdout=b"", stderr=b"Execution timed out")
        except Exception as e:
            logger.error(f"Docker execution failed: {e}")
            return _ProcResult(returncode=1, stdout=b"", stderr=str(e).encode())
