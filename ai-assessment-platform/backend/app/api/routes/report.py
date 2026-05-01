import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.auth.dependencies import get_current_user, require_admin
from app.models.user import User
from app.models.submission import Submission, Report
from app.models.test import Test, Question, TestStatus
from app.services.report_service import get_test_reports

router = APIRouter(prefix="/report", tags=["report"])


@router.get("/history")
async def get_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all completed tests for the current user with summary info."""
    tests_result = await db.execute(
        select(Test)
        .where(
            Test.user_id == current_user.id,
            Test.status.in_([TestStatus.completed, TestStatus.expired]),
        )
        .options(selectinload(Test.questions))
        .order_by(Test.start_time.desc())
    )
    tests = tests_result.scalars().all()

    if not tests:
        return []

    # Collect all question IDs across all tests
    all_question_ids = [q.id for t in tests for q in t.questions]

    # Fetch latest final submission per question for this user in one query
    subs_result = await db.execute(
        select(Submission)
        .where(
            Submission.user_id == current_user.id,
            Submission.is_final.is_(True),
            Submission.question_id.in_(all_question_ids),
        )
        .order_by(Submission.created_at.desc())
    )
    all_subs = subs_result.scalars().all()

    # Deduplicate: latest submission per question
    sub_map: dict[str, Submission] = {}
    for sub in all_subs:
        key = str(sub.question_id)
        if key not in sub_map:
            sub_map[key] = sub

    history = []
    for test in tests:
        q_subs = [sub_map[str(q.id)] for q in test.questions if str(q.id) in sub_map]
        avg_score = round(sum(s.score for s in q_subs) / len(q_subs), 1) if q_subs else 0.0
        history.append({
            "test_id": str(test.id),
            "topics": test.topics,
            "difficulty": test.difficulty,
            "status": test.status.value,
            "score": avg_score,
            "question_count": len(test.questions),
            "submitted_count": len(q_subs),
            "created_at": str(test.start_time),
            "end_time": str(test.end_time) if test.end_time else None,
        })

    return history


@router.get("/admin/all")
async def get_all_reports(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(Report)
        .options(selectinload(Report.submission))
        .offset(skip)
        .limit(limit)
        .order_by(Report.created_at.desc())
    )
    reports = result.scalars().all()
    return [
        {
            "id": str(r.id),
            "submission_id": str(r.submission_id),
            "user_id": str(r.submission.user_id),
            "score": r.submission.score,
            "language": r.submission.language,
            "created_at": str(r.created_at),
        }
        for r in reports
    ]


@router.get("/{test_id}")
async def get_report(
    test_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reports = await get_test_reports(db, test_id, str(current_user.id))
    if reports is None:
        raise HTTPException(status_code=404, detail="Test not found")

    total_score = round(sum(r["score"] for r in reports) / len(reports), 2) if reports else 0.0
    return {
        "test_id": test_id,
        "total_score": total_score,
        "reports": reports,
    }
