import random
from typing import Any
from app.agents.base import BaseAgent


class QuestionGenerationAgent(BaseAgent):
    prompt_file = "question_generation.txt"

    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        questions = result.get("questions", [])
        if not isinstance(questions, list) or len(questions) == 0:
            raise ValueError("Agent returned no questions")

        validated = []
        for i, q in enumerate(questions[:1]):
            validated.append({
                "title": str(q.get("title", "Untitled")),
                "difficulty": q.get("difficulty", "medium"),
                "description": str(q.get("description", "")),
                "constraints": [str(c) for c in q.get("constraints", [])],
                "examples": q.get("examples", []),
                "expected_complexity": {
                    "time": q.get("expected_complexity", {}).get("time", "O(n)"),
                    "space": q.get("expected_complexity", {}).get("space", "O(1)"),
                },
                "tags": [str(t) for t in q.get("tags", [])],
            })

        return {"questions": validated}

    async def generate(self, topics: list[str], used_titles: list[str]) -> dict[str, Any]:
        difficulty = random.choice(["easy", "medium"])
        return await self.run(
            topics=", ".join(topics),
            used_titles=", ".join(used_titles) if used_titles else "none",
            difficulty=difficulty,
        )
