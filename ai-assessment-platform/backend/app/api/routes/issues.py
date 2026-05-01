import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.auth.dependencies import get_current_user, require_admin
from app.models.user import User
from app.models.issue import Issue
from app.models.test import Question, Test
from app.schemas.issue import IssueCreate, IssueOut, IssueUpdate

router = APIRouter(prefix="/issues", tags=["issues"])


@router.post("/", response_model=IssueOut, status_code=status.HTTP_201_CREATED)
async def create_issue(
    payload: IssueCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Validate question_id only for question-related issue types
    QUESTION_TYPES = {"incorrect_question", "wrong_expected_output", "evaluation_error", "unclear_question"}
    question_uuid = None
    if payload.issue_type.value in QUESTION_TYPES:
        if not payload.question_id:
            raise HTTPException(status_code=400, detail="question_id is required for this issue type")
        try:
            question_uuid = uuid.UUID(payload.question_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid question_id")
        result = await db.execute(
            select(Question)
            .join(Test, Question.test_id == Test.id)
            .where(Question.id == question_uuid, Test.user_id == current_user.id)
        )
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Question not found")

    issue = Issue(
        user_id=current_user.id,
        question_id=question_uuid,
        issue_type=payload.issue_type,
        description=payload.description,
    )
    db.add(issue)
    await db.flush()

    return IssueOut(
        id=str(issue.id),
        user_id=str(issue.user_id),
        question_id=str(issue.question_id) if issue.question_id else None,
        issue_type=issue.issue_type.value,
        description=issue.description,
        status=issue.status.value,
        admin_comment=issue.admin_comment,
        created_at=str(issue.created_at),
    )


@router.get("/my", response_model=list[IssueOut])
async def my_issues(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Issue)
        .where(Issue.user_id == current_user.id)
        .order_by(Issue.created_at.desc())
    )
    issues = result.scalars().all()
    return [
        IssueOut(
            id=str(i.id),
            user_id=str(i.user_id),
            question_id=str(i.question_id) if i.question_id else None,
            issue_type=i.issue_type.value,
            description=i.description,
            status=i.status.value,
            admin_comment=i.admin_comment,
            created_at=str(i.created_at),
        )
        for i in issues
    ]


@router.get("/admin/all", response_model=list[IssueOut])
async def all_issues(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(Issue)
        .order_by(Issue.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    issues = result.scalars().all()
    return [
        IssueOut(
            id=str(i.id),
            user_id=str(i.user_id),
            question_id=str(i.question_id) if i.question_id else None,
            issue_type=i.issue_type.value,
            description=i.description,
            status=i.status.value,
            admin_comment=i.admin_comment,
            created_at=str(i.created_at),
        )
        for i in issues
    ]


@router.patch("/admin/{issue_id}", response_model=IssueOut)
async def update_issue(
    issue_id: str,
    payload: IssueUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    result = await db.execute(select(Issue).where(Issue.id == uuid.UUID(issue_id)))
    issue = result.scalar_one_or_none()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    issue.status = payload.status
    if payload.admin_comment is not None:
        issue.admin_comment = payload.admin_comment

    return IssueOut(
        id=str(issue.id),
        user_id=str(issue.user_id),
        question_id=str(issue.question_id),
        issue_type=issue.issue_type.value,
        description=issue.description,
        status=issue.status.value,
        admin_comment=issue.admin_comment,
        created_at=str(issue.created_at),
    )
