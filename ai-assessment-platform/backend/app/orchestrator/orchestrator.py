import asyncio
from typing import Any
from app.agents.question_agent import QuestionGenerationAgent
from app.agents.testcase_agent import TestCaseGenerationAgent
from app.agents.evaluation_agent import CodeEvaluationAgent
from app.agents.quality_agent import CodeQualityAgent
from app.agents.adaptation_agent import DifficultyAdaptationAgent
from app.core.logging import logger


class AssessmentOrchestrator:
    """
    Coordinates all AI agents for the assessment lifecycle.
    Agents run concurrently where possible.
    """

    def __init__(self):
        self.question_agent = QuestionGenerationAgent()
        self.testcase_agent = TestCaseGenerationAgent()
        self.evaluation_agent = CodeEvaluationAgent()
        self.quality_agent = CodeQualityAgent()
        self.adaptation_agent = DifficultyAdaptationAgent()

    async def generate_test(
        self,
        topics: list[str],
        used_titles: list[str] = [],
    ) -> list[dict[str, Any]]:
        """
        Step 1: Generate 3 questions (AI decides difficulty: easy/medium/hard).
        Step 2: Generate test cases for all 3 questions concurrently.
        Returns list of questions each with their test cases.
        """
        logger.info(f"Orchestrator: generating test | topics={topics}")

        question_result = await self.question_agent.generate(
            topics=topics,
            used_titles=used_titles,
        )
        questions = question_result["questions"]

        # Generate test cases sequentially with a gap to avoid rate-limit bursting
        enriched = []
        for i, q in enumerate(questions):
            if i > 0:
                await asyncio.sleep(5)  # 5s gap between calls — stays within free tier RPM
            try:
                tc_result = await self.testcase_agent.generate(
                    title=q["title"],
                    description=q["description"],
                    constraints=q["constraints"],
                    expected_complexity=q["expected_complexity"],
                )
            except Exception as e:
                logger.error(f"Test case generation failed for '{q['title']}': {e}")
                tc_result = {"sample_cases": [], "hidden_cases": [], "edge_cases": [], "large_cases": []}
            enriched.append({**q, "test_cases": tc_result})

        return enriched

    async def evaluate_submission(
        self,
        title: str,
        description: str,
        constraints: list[str],
        code: str,
        language: str,
        failed_cases: list[dict],
        passed_count: int,
        total_count: int,
    ) -> dict[str, Any]:
        """
        Run code evaluation and quality review concurrently.
        Returns merged feedback.
        """
        logger.info(f"Orchestrator: evaluating submission | language={language} passed={passed_count}/{total_count}")

        # Run sequentially to avoid parallel LLM calls hitting rate limits
        try:
            eval_result = await self.evaluation_agent.evaluate(
                title=title,
                description=description,
                constraints=constraints,
                code=code,
                language=language,
                failed_cases=failed_cases,
                passed_count=passed_count,
                total_count=total_count,
            )
        except Exception as e:
            logger.error(f"Evaluation agent failed: {e}")
            eval_result = _default_eval_feedback()

        await asyncio.sleep(3)  # brief gap between LLM calls

        try:
            quality_result = await self.quality_agent.review(
                title=title,
                language=language,
                code=code,
            )
        except Exception as e:
            logger.error(f"Quality agent failed: {e}")
            quality_result = _default_quality_feedback()

        return {"ai_feedback": eval_result, "code_quality_feedback": quality_result}

    async def adapt_difficulty(
        self,
        performance_history: list[dict],
        questions_attempted: int,
        average_score: float,
        avg_time_minutes: float,
        topics_covered: list[str],
        current_difficulty: str,
    ) -> dict[str, Any]:
        return await self.adaptation_agent.adapt(
            performance_history=performance_history,
            questions_attempted=questions_attempted,
            average_score=average_score,
            avg_time_minutes=avg_time_minutes,
            topics_covered=topics_covered,
            current_difficulty=current_difficulty,
        )


def _default_eval_feedback() -> dict:
    return {
        "summary": "Evaluation unavailable at this time.",
        "mistakes": [],
        "suggested_fixes": [],
        "corrected_solution": "",
        "complexity_analysis": {
            "submitted_time": "O(?)", "submitted_space": "O(?)",
            "optimal_time": "O(?)", "optimal_space": "O(?)", "is_optimal": False,
        },
        "optimal_approach": "",
        "improvement_tips": [],
    }


def _default_quality_feedback() -> dict:
    return {
        "overall_score": 0,
        "grade": "N/A",
        "category_scores": {},
        "issues": [],
        "best_practices_feedback": [],
        "security_concerns": [],
        "unnecessary_computations": [],
        "positive_aspects": [],
    }


# Singleton instance
orchestrator = AssessmentOrchestrator()
