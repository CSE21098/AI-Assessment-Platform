import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.auth.dependencies import require_admin
from app.models.user import User
from app.models.test import Test, Question
from app.models.submission import Submission, Report
from app.models.issue import Issue, IssueStatus

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users")
async def list_users(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(User).offset(skip).limit(limit).order_by(User.created_at.desc())
    )
    users = result.scalars().all()
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "role": u.role.value,
            "is_active": u.is_active,
            "created_at": str(u.created_at),
        }
        for u in users
    ]


@router.get("/stats")
async def dashboard_stats(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    total_tests = (await db.execute(select(func.count(Test.id)))).scalar()
    total_submissions = (await db.execute(select(func.count(Submission.id)))).scalar()
    open_issues = (await db.execute(
        select(func.count(Issue.id)).where(Issue.status == IssueStatus.open)
    )).scalar()
    avg_score = (await db.execute(select(func.avg(Submission.score)))).scalar()

    return {
        "total_users": total_users,
        "total_tests": total_tests,
        "total_submissions": total_submissions,
        "open_issues": open_issues,
        "average_score": round(float(avg_score or 0), 2),
    }


@router.get("/submissions")
async def list_submissions(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(Submission)
        .offset(skip)
        .limit(limit)
        .order_by(Submission.created_at.desc())
    )
    subs = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "user_id": str(s.user_id),
            "question_id": str(s.question_id),
            "language": s.language,
            "score": s.score,
            "passed_cases": s.passed_cases,
            "total_cases": s.total_cases,
            "is_final": s.is_final,
            "created_at": str(s.created_at),
        }
        for s in subs
    ]


@router.get("/submissions/{submission_id}")
async def get_submission_detail(
    submission_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    try:
        sid = uuid.UUID(submission_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid submission_id")

    sub = (await db.execute(
        select(Submission)
        .options(selectinload(Submission.report))
        .where(Submission.id == sid)
    )).scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    user = (await db.execute(select(User).where(User.id == sub.user_id))).scalar_one_or_none()
    question = (await db.execute(select(Question).where(Question.id == sub.question_id))).scalar_one_or_none()

    r = sub.report
    return {
        "submission_id": str(sub.id),
        "user_email": user.email if user else "Unknown",
        "question_title": question.title if question else "Unknown",
        "language": sub.language,
        "code": sub.code,
        "score": sub.score,
        "passed_cases": sub.passed_cases,
        "failed_cases": sub.failed_cases,
        "total_cases": sub.total_cases,
        "created_at": str(sub.created_at),
        "test_results": r.test_results if r else [],
        "ai_feedback": r.ai_feedback if r else None,
        "code_quality_feedback": r.code_quality_feedback if r else None,
        "suggested_solution": r.suggested_solution if r else None,
    }


@router.get("/users/{user_id}/submissions")
async def get_user_submissions(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user_id")

    user = (await db.execute(select(User).where(User.id == uid))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Load all tests for this user with questions
    tests_result = await db.execute(
        select(Test)
        .options(selectinload(Test.questions))
        .where(Test.user_id == uid)
        .order_by(Test.start_time.desc())
    )
    tests = tests_result.scalars().all()

    question_map: dict[str, str] = {}
    for t in tests:
        for q in t.questions:
            question_map[str(q.id)] = q.title

    # Load all final submissions for this user
    subs_result = await db.execute(
        select(Submission)
        .where(Submission.user_id == uid, Submission.is_final.is_(True))
        .order_by(Submission.created_at.desc())
    )
    submissions = subs_result.scalars().all()

    return {
        "user": {"id": str(user.id), "email": user.email},
        "tests": [
            {
                "id": str(t.id),
                "difficulty": t.difficulty,
                "topics": t.topics,
                "status": t.status.value,
                "created_at": str(t.start_time),
                "question_count": len(t.questions),
            }
            for t in tests
        ],
        "submissions": [
            {
                "id": str(s.id),
                "question_id": str(s.question_id),
                "question_title": question_map.get(str(s.question_id), "Unknown"),
                "language": s.language,
                "code": s.code,
                "score": s.score,
                "passed_cases": s.passed_cases,
                "failed_cases": s.failed_cases,
                "total_cases": s.total_cases,
                "created_at": str(s.created_at),
            }
            for s in submissions
        ],
    }


@router.get("/users/{user_id}/reports")
async def get_user_reports(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user_id")

    subs_result = await db.execute(
        select(Submission)
        .options(selectinload(Submission.report))
        .where(Submission.user_id == uid, Submission.is_final.is_(True))
        .order_by(Submission.created_at.desc())
    )
    submissions = subs_result.scalars().all()

    # Build question title map
    q_ids = list({s.question_id for s in submissions})
    question_map: dict[str, str] = {}
    if q_ids:
        q_result = await db.execute(select(Question).where(Question.id.in_(q_ids)))
        for q in q_result.scalars().all():
            question_map[str(q.id)] = q.title

    reports = []
    for sub in submissions:
        if sub.report:
            reports.append({
                "id": str(sub.report.id),
                "submission_id": str(sub.id),
                "question_title": question_map.get(str(sub.question_id), "Unknown"),
                "language": sub.language,
                "code": sub.code,
                "score": sub.score,
                "passed_cases": sub.passed_cases,
                "failed_cases": sub.failed_cases,
                "total_cases": sub.total_cases,
                "test_results": sub.report.test_results,
                "ai_feedback": sub.report.ai_feedback,
                "code_quality_feedback": sub.report.code_quality_feedback,
                "suggested_solution": sub.report.suggested_solution,
                "created_at": str(sub.report.created_at),
            })

    return reports
