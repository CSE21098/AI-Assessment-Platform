import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.test import Test, Question, TestStatus
from app.services.test_service import start_test, get_active_test, finish_test
from app.schemas.test import TestStartRequest, TestOut, QuestionOut, FinishTestRequest

router = APIRouter(prefix="/test", tags=["test"])


@router.post("/start", response_model=TestOut)
async def start(
    payload: TestStartRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    active = await get_active_test(db, current_user)
    if active:
        raise HTTPException(status_code=400, detail="You already have an active test. Finish it first.")

    test = await start_test(
        db=db,
        user=current_user,
        topics=payload.topics,
    )

    # Reload with questions
    result = await db.execute(
        select(Test)
        .where(Test.id == test.id)
        .options(selectinload(Test.questions))
    )
    test = result.scalar_one()

    return TestOut(
        id=str(test.id),
        status=test.status.value,
        difficulty=test.difficulty,
        topics=test.topics,
        start_time=str(test.start_time),
        questions=[
            QuestionOut(
                id=str(q.id),
                title=q.title,
                difficulty=q.difficulty,
                description=q.description,
                constraints=q.constraints,
                examples=q.examples,
                expected_complexity=q.expected_complexity,
                tags=q.tags,
                order_index=q.order_index,
            )
            for q in sorted(test.questions, key=lambda x: x.order_index)
        ],
    )


@router.delete("/abandon")
async def abandon(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Test).where(Test.user_id == current_user.id, Test.status == TestStatus.active)
    )
    test = result.scalar_one_or_none()
    if not test:
        raise HTTPException(status_code=404, detail="No active test found")
    test.status = TestStatus.expired
    from datetime import datetime
    test.end_time = datetime.utcnow()
    await db.commit()
    return {"message": "Test abandoned"}


@router.post("/finish")
async def finish(
    payload: FinishTestRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Test).where(
            Test.id == uuid.UUID(payload.test_id),
            Test.user_id == current_user.id,
        )
    )
    test = result.scalar_one_or_none()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    if test.status != TestStatus.active:
        raise HTTPException(status_code=400, detail="Test is not active")

    test = await finish_test(db, test)
    return {"message": "Test finished", "test_id": str(test.id)}


@router.get("/active")
async def get_active(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    test = await get_active_test(db, current_user)
    if not test:
        return {"active": False}

    result = await db.execute(
        select(Test).where(Test.id == test.id).options(selectinload(Test.questions))
    )
    test = result.scalar_one()
    return {
        "active": True,
        "test": TestOut(
            id=str(test.id),
            status=test.status.value,
            difficulty=test.difficulty,
            topics=test.topics,
            start_time=str(test.start_time),
            questions=[
                QuestionOut(
                    id=str(q.id),
                    title=q.title,
                    difficulty=q.difficulty,
                    description=q.description,
                    constraints=q.constraints,
                    examples=q.examples,
                    expected_complexity=q.expected_complexity,
                    tags=q.tags,
                    order_index=q.order_index,
                )
                for q in sorted(test.questions, key=lambda x: x.order_index)
            ],
        ),
    }
