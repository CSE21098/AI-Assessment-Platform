from typing import Any
from app.agents.base import BaseAgent


class TestCaseGenerationAgent(BaseAgent):
    prompt_file = "test_case_generation.txt"

    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        def clean_cases(cases: list, is_sample: bool, is_hidden: bool) -> list:
            cleaned = []
            for c in cases:
                if not c.get("input") or not c.get("expected_output"):
                    continue
                cleaned.append({
                    "input": str(c["input"]),
                    "expected_output": str(c["expected_output"]),
                    "case_type": str(c.get("case_type", "normal")),
                    "is_sample": is_sample,
                    "is_hidden": is_hidden,
                })
            return cleaned

        return {
            "sample_cases": clean_cases(result.get("sample_cases", []), True, False),
            "hidden_cases": clean_cases(result.get("hidden_cases", []), False, True),
            "edge_cases": clean_cases(result.get("edge_cases", []), False, True),
            "large_cases": clean_cases(result.get("large_cases", []), False, True),
        }

    async def generate(self, title: str, description: str, constraints: list[str], expected_complexity: dict) -> dict[str, Any]:
        return await self.run(
            model="gemini-2.5-flash",
            max_tokens=4096,
            title=title,
            description=description,
            constraints="\n".join(f"- {c}" for c in constraints),
            expected_complexity=f"Time: {expected_complexity.get('time')}, Space: {expected_complexity.get('space')}",
        )
