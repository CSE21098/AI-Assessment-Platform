import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.test import Question, TestCase
from app.models.submission import Submission, SubmissionStatus
from app.models.user import User
from app.compiler.execution_service import execution_service, TestCaseResult
from app.services.report_service import generate_report
from app.core.logging import logger


async def run_code(
    db: AsyncSession,
    user: User,
    question_id: str,
    code: str,
    language: str,
) -> dict:
    """Run code against sample test cases only (visible to user)."""
    cases = await _get_test_cases(db, question_id, sample_only=True)
    if not cases:
        return {"passed": 0, "failed": 0, "total": 0, "results": []}

    results = await execution_service.run_against_cases(
        code=code, language=language, test_cases=cases
    )
    return _format_run_response(results)


async def submit_code(
    db: AsyncSession,
    user: User,
    question_id: str,
    code: str,
    language: str,
    is_final: bool,
) -> dict:
    """Run code against all test cases, persist submission + report."""
    # Validate question exists
    q_result = await db.execute(select(Question).where(Question.id == uuid.UUID(question_id)))
    question = q_result.scalar_one_or_none()
    if not question:
        raise ValueError("Question not found")

    all_cases = await _get_test_cases(db, question_id, sample_only=False)
    if not all_cases:
        logger.warning(f"No test cases found for question {question_id} — scoring as 0")
        passed, failed, score, avg_time = 0, 0, 0.0, 0.0
        results = []
    else:
        results = await execution_service.run_against_cases(
            code=code, language=language, test_cases=all_cases
        )
        passed = sum(1 for r in results if r.passed)
        failed = len(results) - passed
        score = execution_service.compute_score(results)
        avg_time = sum(r.execution_time_ms for r in results) / len(results) if results else 0

    submission = Submission(
        question_id=uuid.UUID(question_id),
        user_id=user.id,
        code=code,
        language=language,
        passed_cases=passed,
        failed_cases=failed,
        total_cases=len(results),
        score=score,
        status=SubmissionStatus.completed,
        execution_time_ms=avg_time,
        is_final=is_final,
    )
    db.add(submission)
    await db.flush()

    test_results = [
        {
            "input": r.input,
            "expected": r.expected,
            "actual": r.actual,
            "passed": r.passed,
            "status": r.status,
            "execution_time_ms": r.execution_time_ms,
            "error": r.error,
        }
        for r in results
    ]

    # Generate AI report only on final submission
    report = None
    if is_final:
        report = await generate_report(db, submission, test_results)

    logger.info(f"Submission {submission.id}: {passed}/{len(results)} passed, score={score}")

    return {
        "submission_id": str(submission.id),
        "passed": passed,
        "failed": failed,
        "total": len(results),
        "score": score,
        "results": _format_run_response(results)["results"],
        "report_id": str(report.id) if report else None,
    }


async def _get_test_cases(
    db: AsyncSession,
    question_id: str,
    sample_only: bool,
) -> list[dict]:
    query = select(TestCase).where(TestCase.question_id == uuid.UUID(question_id))
    if sample_only:
        query = query.where(TestCase.is_sample.is_(True))

    result = await db.execute(query)
    cases = result.scalars().all()
    logger.info(f"Found {len(cases)} {'sample' if sample_only else 'all'} test cases for question {question_id}")
    return [{"input": c.input_data, "expected_output": c.expected_output} for c in cases]


def _format_run_response(results: list[TestCaseResult]) -> dict:
    passed = sum(1 for r in results if r.passed)
    return {
        "passed": passed,
        "failed": len(results) - passed,
        "total": len(results),
        "results": [
            {
                "input": r.input,
                "expected": r.expected,
                "actual": r.actual,
                "passed": r.passed,
                "status": r.status,
                "execution_time_ms": r.execution_time_ms,
                "error": r.error if not r.passed else None,
            }
            for r in results
        ],
    }
