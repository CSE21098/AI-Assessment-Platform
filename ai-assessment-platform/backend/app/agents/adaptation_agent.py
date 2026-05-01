from typing import Any
from app.agents.base import BaseAgent


class DifficultyAdaptationAgent(BaseAgent):
    prompt_file = "difficulty_adaptation.txt"

    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        difficulty = result.get("recommended_difficulty", "medium")
        if difficulty not in ("easy", "medium", "hard"):
            difficulty = "medium"

        allowed_topics = {
            "array", "string", "dp", "graph", "tree", "linked_list",
            "sorting", "binary_search", "stack", "queue", "hash_map", "recursion",
        }
        topics = [t for t in result.get("recommended_topics", []) if t in allowed_topics]
        if not topics:
            topics = ["array", "string"]

        return {
            "recommended_difficulty": difficulty,
            "recommended_topics": topics,
            "reasoning": str(result.get("reasoning", "")),
            "focus_areas": [str(f) for f in result.get("focus_areas", [])],
            "strength_areas": [str(s) for s in result.get("strength_areas", [])],
        }

    async def adapt(
        self,
        performance_history: list[dict],
        questions_attempted: int,
        average_score: float,
        avg_time_minutes: float,
        topics_covered: list[str],
        current_difficulty: str,
    ) -> dict[str, Any]:
        history_str = "\n".join(
            f"- Test {i+1}: score={p.get('score')}%, difficulty={p.get('difficulty')}"
            for i, p in enumerate(performance_history[-5:])
        ) or "No history yet"

        return await self.run(
            performance_history=history_str,
            questions_attempted=questions_attempted,
            average_score=round(average_score, 1),
            avg_time_minutes=round(avg_time_minutes, 1),
            topics_covered=", ".join(topics_covered),
            current_difficulty=current_difficulty,
        )
