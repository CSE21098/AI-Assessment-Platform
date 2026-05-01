import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.submission import Submission, Report
from app.models.test import Question, Test
from app.orchestrator.orchestrator import orchestrator
from app.core.logging import logger


async def generate_report(
    db: AsyncSession,
    submission: Submission,
    test_results: list[dict],
) -> Report:
    """Run AI evaluation + quality review and persist report."""

    # Load question with constraints
    q_result = await db.execute(select(Question).where(Question.id == submission.question_id))
    question = q_result.scalar_one()

    failed_cases = [r for r in test_results if not r["passed"]]

    feedback = await orchestrator.evaluate_submission(
        title=question.title,
        description=question.description,
        constraints=question.constraints,
        code=submission.code,
        language=submission.language,
        failed_cases=[
            {"input": r["input"], "expected": r["expected"], "actual": r["actual"]}
            for r in failed_cases
        ],
        passed_count=submission.passed_cases,
        total_count=submission.total_cases,
    )

    report = Report(
        submission_id=submission.id,
        ai_feedback=feedback["ai_feedback"],
        code_quality_feedback=feedback["code_quality_feedback"],
        suggested_solution=feedback["ai_feedback"].get("corrected_solution", ""),
        test_results=test_results,
    )
    db.add(report)
    logger.info(f"Report generated for submission {submission.id}")
    return report


async def get_test_reports(db: AsyncSession, test_id: str, user_id: str) -> list[dict]:
    """Fetch all reports for a test, ensuring ownership."""
    result = await db.execute(
        select(Test).where(
            Test.id == uuid.UUID(test_id),
            Test.user_id == uuid.UUID(user_id),
        )
    )
    test = result.scalar_one_or_none()
    if not test:
        return None

    # Fetch all questions for this test in one query
    q_result = await db.execute(
        select(Question).where(Question.test_id == uuid.UUID(test_id))
    )
    question_map = {str(q.id): q for q in q_result.scalars().all()}
    question_ids = list(question_map.keys())

    if not question_ids:
        return []

    submissions_result = await db.execute(
        select(Submission)
        .where(
            Submission.user_id == uuid.UUID(user_id),
            Submission.is_final.is_(True),
            Submission.question_id.in_([uuid.UUID(qid) for qid in question_ids]),
        )
        .options(selectinload(Submission.report))
        .order_by(Submission.created_at.desc())
    )
    all_submissions = submissions_result.scalars().all()

    # Keep only the latest final submission per question
    seen: set[str] = set()
    submissions = []
    for sub in all_submissions:
        qid = str(sub.question_id)
        if qid not in seen:
            seen.add(qid)
            submissions.append(sub)

    reports = []
    for sub in submissions:
        question = question_map.get(str(sub.question_id))
        if not question:
            continue
        if sub.report:
            reports.append({
                "id": str(sub.report.id),
                "submission_id": str(sub.id),
                "question_id": str(sub.question_id),
                "question_title": question.title,
                "language": sub.language,
                "passed_cases": sub.passed_cases,
                "failed_cases": sub.failed_cases,
                "total_cases": sub.total_cases,
                "score": sub.score,
                "test_results": sub.report.test_results,
                "ai_feedback": sub.report.ai_feedback,
                "code_quality_feedback": sub.report.code_quality_feedback,
                "suggested_solution": sub.report.suggested_solution,
                "created_at": str(sub.report.created_at),
            })

    return reports
