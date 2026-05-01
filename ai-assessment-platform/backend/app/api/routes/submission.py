import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.test import Question, Test
from app.schemas.test import RunCodeRequest, SubmitCodeRequest
from app.services.submission_service import run_code, submit_code

router = APIRouter(prefix="/test", tags=["submission"])


async def _validate_question_ownership(
    db: AsyncSession, question_id: str, user: User
) -> Question:
    result = await db.execute(
        select(Question)
        .join(Test, Question.test_id == Test.id)
        .where(
            Question.id == uuid.UUID(question_id),
            Test.user_id == user.id,
        )
    )
    question = result.scalar_one_or_none()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@router.post("/run")
async def run(
    payload: RunCodeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _validate_question_ownership(db, payload.question_id, current_user)
    result = await run_code(
        db=db,
        user=current_user,
        question_id=payload.question_id,
        code=payload.code,
        language=payload.language.value,
    )
    return result


@router.post("/submit")
async def submit(
    payload: SubmitCodeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _validate_question_ownership(db, payload.question_id, current_user)
    try:
        result = await submit_code(
            db=db,
            user=current_user,
            question_id=payload.question_id,
            code=payload.code,
            language=payload.language.value,
            is_final=payload.is_final,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return result
