from typing import Any
from app.agents.base import BaseAgent


class CodeQualityAgent(BaseAgent):
    prompt_file = "code_quality.txt"

    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        category_scores = result.get("category_scores", {})
        categories = [
            "naming_conventions", "modularity", "readability",
            "exception_handling", "edge_case_handling", "time_complexity",
            "space_complexity", "coding_standards", "security",
        ]
        cleaned_scores = {
            cat: max(0, min(10, int(category_scores.get(cat, 5))))
            for cat in categories
        }
        overall = round(sum(cleaned_scores.values()) / len(cleaned_scores), 1)

        grade_map = [(9, "A"), (7, "B"), (5, "C"), (3, "D")]
        grade = next((g for threshold, g in grade_map if overall >= threshold), "F")

        return {
            "overall_score": overall,
            "grade": grade,
            "category_scores": cleaned_scores,
            "issues": [
                {
                    "category": str(i.get("category", "")),
                    "severity": str(i.get("severity", "info")),
                    "description": str(i.get("description", "")),
                    "suggestion": str(i.get("suggestion", "")),
                }
                for i in result.get("issues", [])
            ],
            "best_practices_feedback": [str(f) for f in result.get("best_practices_feedback", [])],
            "security_concerns": [str(s) for s in result.get("security_concerns", [])],
            "unnecessary_computations": [str(u) for u in result.get("unnecessary_computations", [])],
            "positive_aspects": [str(p) for p in result.get("positive_aspects", [])],
        }

    async def review(self, title: str, language: str, code: str) -> dict[str, Any]:
        return await self.run(title=title, language=language, code=code)
