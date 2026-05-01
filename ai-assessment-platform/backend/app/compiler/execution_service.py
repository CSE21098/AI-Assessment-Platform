import asyncio
import re
from dataclasses import dataclass
from app.compiler.judge0_client import Judge0Client, ExecutionResult
from app.compiler.docker_sandbox import DockerSandbox
from app.compiler.languages import get_language_config
from app.core.config import settings
from app.core.logging import logger


@dataclass
class TestCaseResult:
    input: str
    expected: str
    actual: str
    passed: bool
    status: str
    execution_time_ms: float
    error: str = ""


class ExecutionService:
    def __init__(self):
        self._judge0 = Judge0Client()
        self._docker = DockerSandbox()

    async def run_single(
        self,
        code: str,
        language: str,
        stdin: str,
    ) -> ExecutionResult:
        config = get_language_config(language)
        if settings.USE_DOCKER_COMPILER:
            return await self._docker.execute(source_code=code, stdin=stdin, language=language, config=config)
        return await self._judge0.execute(source_code=code, stdin=stdin, config=config)

    async def run_against_cases(
        self,
        code: str,
        language: str,
        test_cases: list[dict],
        max_concurrent: int = 5,
    ) -> list[TestCaseResult]:
        """
        Run code against multiple test cases with concurrency control.
        Each case: {"input": str, "expected_output": str}
        """
        semaphore = asyncio.Semaphore(max_concurrent)

        async def run_one(case: dict) -> TestCaseResult:
            async with semaphore:
                try:
                    result = await self.run_single(
                        code=code,
                        language=language,
                        stdin=case["input"],
                    )
                    actual = result.stdout.strip()
                    expected = case["expected_output"].strip()
                    passed = _outputs_match(actual, expected) and result.status == "accepted"

                    return TestCaseResult(
                        input=case["input"],
                        expected=expected,
                        actual=actual,
                        passed=passed,
                        status=result.status,
                        execution_time_ms=result.execution_time_ms,
                        error=result.stderr or result.compile_error,
                    )
                except Exception as e:
                    logger.error(f"Execution error: {e}")
                    return TestCaseResult(
                        input=case["input"],
                        expected=case["expected_output"],
                        actual="",
                        passed=False,
                        status="runtime_error",
                        execution_time_ms=0,
                        error=str(e),
                    )

        tasks = [run_one(case) for case in test_cases]
        return await asyncio.gather(*tasks)

    def compute_score(self, results: list[TestCaseResult]) -> float:
        if not results:
            return 0.0
        passed = sum(1 for r in results if r.passed)
        return round((passed / len(results)) * 100, 2)


execution_service = ExecutionService()


def _normalize(s: str) -> str:
    s = s.strip().lower()
    # Remove list/bracket formatting
    s = re.sub(r"[\[\](),]", " ", s)
    # Repeatedly strip leading label prefixes (e.g. "processed orders: ", "output: ")
    for _ in range(5):
        new = re.sub(r"^[a-z][a-z\s]*:\s*", "", s)
        if new == s:
            break
        s = new
    # Collapse whitespace
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _extract_tokens(s: str) -> list[str]:
    """Extract all number/word tokens from a string for token-level comparison."""
    return re.findall(r"[\w.+-]+", s.lower())


def _outputs_match(actual: str, expected: str) -> bool:
    if not actual:
        return False

    exp = expected.strip()
    exp_tokens = _extract_tokens(_normalize(exp))
    lines = [l.strip() for l in actual.splitlines() if l.strip()]

    candidates = [actual.strip()] + lines

    for candidate in candidates:
        # Exact
        if candidate == exp:
            return True
        normed = _normalize(candidate)
        # Normalized exact
        if normed == _normalize(exp):
            return True
        # Token match on normalized candidate vs normalized expected
        if _extract_tokens(normed) == exp_tokens:
            return True

    return False
