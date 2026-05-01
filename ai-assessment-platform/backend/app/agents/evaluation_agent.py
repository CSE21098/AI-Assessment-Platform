from typing import Any
from app.agents.base import BaseAgent


class CodeEvaluationAgent(BaseAgent):
    prompt_file = "code_evaluation.txt"

    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        complexity = result.get("complexity_analysis", {})
        return {
            "summary": str(result.get("summary", "")),
            "mistakes": [
                {
                    "type": str(m.get("type", "logic_error")),
                    "description": str(m.get("description", "")),
                    "line_hint": str(m.get("line_hint", "")),
                }
                for m in result.get("mistakes", [])
            ],
            "suggested_fixes": [
                {
                    "description": str(f.get("description", "")),
                    "code_snippet": str(f.get("code_snippet", "")),
                }
                for f in result.get("suggested_fixes", [])
            ],
            "corrected_solution": str(result.get("corrected_solution", "")),
            "complexity_analysis": {
                "submitted_time": str(complexity.get("submitted_time", "O(?)")),
                "submitted_space": str(complexity.get("submitted_space", "O(?)")),
                "optimal_time": str(complexity.get("optimal_time", "O(?)")),
                "optimal_space": str(complexity.get("optimal_space", "O(?)")),
                "is_optimal": bool(complexity.get("is_optimal", False)),
            },
            "optimal_approach": str(result.get("optimal_approach", "")),
            "improvement_tips": [str(t) for t in result.get("improvement_tips", [])],
        }

    async def evaluate(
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
        failed_str = "\n".join(
            f"Input: {c['input']}\nExpected: {c['expected']}\nActual: {c['actual']}"
            for c in failed_cases[:5]  # limit to 5 to avoid token overflow
        ) or "None (all passed)"

        return await self.run(
            title=title,
            description=description,
            constraints="\n".join(f"- {c}" for c in constraints),
            code=code,
            language=language,
            failed_cases=failed_str,
            passed_count=passed_count,
            total_count=total_count,
        )
