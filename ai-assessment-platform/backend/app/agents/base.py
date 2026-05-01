from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any
from app.agents.llm_provider import invoke_llm
from app.core.logging import logger

PROMPTS_DIR = Path(__file__).parent.parent / "prompts"


class BaseAgent(ABC):
    prompt_file: str

    def _load_prompt(self) -> str:
        return (PROMPTS_DIR / self.prompt_file).read_text(encoding="utf-8")

    def _build_prompt(self, **kwargs: Any) -> str:
        template = self._load_prompt()
        return template.format(**kwargs)

    async def run(self, model: str | None = None, max_tokens: int = 4096, **kwargs: Any) -> dict[str, Any]:
        prompt = self._build_prompt(**kwargs)
        logger.info(f"{self.__class__.__name__} invoking LLM")
        result = await invoke_llm(prompt, model=model, max_tokens=max_tokens)
        return self._validate(result)

    @abstractmethod
    def _validate(self, result: dict[str, Any]) -> dict[str, Any]:
        """Validate and sanitize LLM output."""
        ...
