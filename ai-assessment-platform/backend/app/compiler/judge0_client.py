import base64
import asyncio
import httpx
from dataclasses import dataclass
from app.core.config import settings
from app.core.logging import logger
from app.compiler.languages import LanguageConfig


@dataclass
class ExecutionResult:
    stdout: str
    stderr: str
    status: str          # "accepted" | "wrong_answer" | "time_limit" | "runtime_error" | "compile_error"
    execution_time_ms: float
    memory_kb: float
    compile_error: str = ""


# Judge0 status IDs
_STATUS_MAP = {
    1: "queued",
    2: "processing",
    3: "accepted",
    4: "wrong_answer",
    5: "time_limit",
    6: "compile_error",
    7: "runtime_error",
    8: "runtime_error",
    9: "runtime_error",
    10: "runtime_error",
    11: "runtime_error",
    12: "runtime_error",
    13: "internal_error",
    14: "exec_format_error",
}


def _b64(text: str) -> str:
    return base64.b64encode(text.encode()).decode()


def _decode(value: str | None) -> str:
    if not value:
        return ""
    try:
        return base64.b64decode(value).decode("utf-8", errors="replace")
    except Exception:
        return value


class Judge0Client:
    def __init__(self):
        self.base_url = settings.JUDGE0_API_URL.rstrip("/")
        self.headers = {"Content-Type": "application/json"}
        # Only add RapidAPI auth headers if a key is explicitly configured
        if settings.JUDGE0_API_KEY:
            self.headers["X-RapidAPI-Key"] = settings.JUDGE0_API_KEY
            self.headers["X-RapidAPI-Host"] = "judge0-ce.p.rapidapi.com"

    async def execute(
        self,
        source_code: str,
        stdin: str,
        config: LanguageConfig,
    ) -> ExecutionResult:
        payload = {
            "language_id": config.judge0_id,
            "source_code": _b64(source_code),
            "stdin": _b64(stdin),
            "cpu_time_limit": config.timeout_seconds,
            "memory_limit": config.memory_limit_kb,
            "enable_network": False,
            "base64_encoded": True,
        }

        async with httpx.AsyncClient(timeout=30) as client:
            # Submit
            resp = await client.post(
                f"{self.base_url}/submissions?base64_encoded=true&wait=false",
                json=payload,
                headers=self.headers,
            )
            resp.raise_for_status()
            token = resp.json()["token"]

            # Poll for result
            return await self._poll(client, token)

    async def _poll(self, client: httpx.AsyncClient, token: str) -> ExecutionResult:
        for attempt in range(20):
            await asyncio.sleep(0.5 + attempt * 0.2)
            resp = await client.get(
                f"{self.base_url}/submissions/{token}?base64_encoded=true",
                headers=self.headers,
            )
            resp.raise_for_status()
            data = resp.json()
            status_id = data.get("status", {}).get("id", 1)

            if status_id <= 2:  # still queued/processing
                continue

            status = _STATUS_MAP.get(status_id, "unknown")
            stdout = _decode(data.get("stdout"))
            stderr = _decode(data.get("stderr"))
            compile_output = _decode(data.get("compile_output"))

            return ExecutionResult(
                stdout=stdout.strip(),
                stderr=stderr.strip(),
                status=status,
                execution_time_ms=float(data.get("time") or 0) * 1000,
                memory_kb=float(data.get("memory") or 0),
                compile_error=compile_output.strip(),
            )

        logger.warning(f"Judge0 polling timed out for token {token}")
        return ExecutionResult(
            stdout="", stderr="Execution timed out", status="time_limit",
            execution_time_ms=0, memory_kb=0,
        )
