import uuid
from typing import Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.test import Test, Question, TestCase, TestStatus
from app.models.user import User
from app.orchestrator.orchestrator import orchestrator
from app.core.logging import logger


async def start_test(
    db: AsyncSession,
    user: User,
    topics: list[str],
) -> Test:
    """Create a new test, generate questions + test cases via orchestrator, persist to DB."""

    result = await db.execute(
        select(Question.title)
        .join(Test, Question.test_id == Test.id)
        .where(Test.user_id == user.id)
    )
    used_titles = [row[0] for row in result.fetchall()]

    test = Test(user_id=user.id, difficulty="mixed", topics=topics)
    db.add(test)
    await db.flush()

    enriched_questions = await orchestrator.generate_test(
        topics=topics,
        used_titles=used_titles,
    )

    for idx, q_data in enumerate(enriched_questions):
        question = Question(
            test_id=test.id,
            title=q_data["title"],
            difficulty=q_data.get("difficulty", "medium"),
            description=q_data["description"],
            constraints=q_data["constraints"],
            examples=q_data["examples"],
            expected_complexity=q_data["expected_complexity"],
            tags=q_data["tags"],
            order_index=idx,
        )
        db.add(question)
        await db.flush()

        tc_data = q_data.get("test_cases", {})
        all_cases = (
            tc_data.get("sample_cases", [])
            + tc_data.get("hidden_cases", [])
            + tc_data.get("edge_cases", [])
            + tc_data.get("large_cases", [])
        )
        for case in all_cases:
            db.add(TestCase(
                question_id=question.id,
                input_data=case["input"],
                expected_output=case["expected_output"],
                is_sample=case.get("is_sample", False),
                is_hidden=case.get("is_hidden", False),
                case_type=case.get("case_type", "normal"),
            ))

    await db.commit()
    logger.info(f"Test {test.id} created for user {user.id} with {len(enriched_questions)} questions")
    return test


async def get_active_test(db: AsyncSession, user: User) -> Test | None:
    result = await db.execute(
        select(Test).where(Test.user_id == user.id, Test.status == TestStatus.active)
    )
    return result.scalar_one_or_none()


async def finish_test(db: AsyncSession, test: Test) -> Test:
    from datetime import datetime
    test.status = TestStatus.completed
    test.end_time = datetime.utcnow()
    return test
