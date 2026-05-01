import json
import re
import asyncio
from typing import Any
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
from app.core.config import settings
from app.core.logging import logger

try:
    import json5
    _has_json5 = True
except ImportError:
    _has_json5 = False


def get_llm(model: str | None = None, max_tokens: int = 4096) -> ChatGoogleGenerativeAI:
    return ChatGoogleGenerativeAI(
        model=model or settings.LLM_MODEL,
        google_api_key=settings.GEMINI_API_KEY,
        temperature=settings.LLM_TEMPERATURE,
        convert_system_message_to_human=True,
        request_timeout=60,
        max_output_tokens=max_tokens,
    )


def extract_json(text: str) -> dict:
    """Extract JSON from LLM response with multiple fallback strategies."""
    # Strategy 0: extract content inside ```json ... ``` or ``` ... ``` fences first
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fence_match:
        candidate = fence_match.group(1).strip()
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            if _has_json5:
                try:
                    return json5.loads(candidate)
                except Exception:
                    pass

    # Strip any remaining fence markers
    cleaned = re.sub(r"```(?:json)?", "", text).strip().rstrip("`").strip()

    # Strategy 1: strict json.loads
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Strategy 2: extract outermost {...} block then strict parse
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
        # Strategy 3: json5 (handles trailing commas, single quotes, comments)
        if _has_json5:
            try:
                return json5.loads(match.group())
            except Exception:
                pass

    # Strategy 4: json5 on full cleaned text
    if _has_json5:
        try:
            return json5.loads(cleaned)
        except Exception:
            pass

    # Strategy 5: attempt to close truncated JSON by balancing braces/brackets
    try:
        fixed = _close_truncated_json(cleaned)
        return json.loads(fixed)
    except Exception:
        pass

    raise ValueError(f"Could not extract valid JSON from LLM response: {text[:300]}")


def _close_truncated_json(text: str) -> str:
    """Attempt to close a truncated JSON string by balancing braces and brackets."""
    # Truncate at last complete value boundary
    # Find last comma or closing brace/bracket that looks complete
    stack = []
    in_string = False
    escape_next = False
    last_safe = 0
    for i, ch in enumerate(text):
        if escape_next:
            escape_next = False
            continue
        if ch == '\\' and in_string:
            escape_next = True
            continue
        if ch == '"':
            in_string = not in_string
        if in_string:
            continue
        if ch in ('{', '['):
            stack.append(ch)
        elif ch in ('}', ']'):
            if stack:
                stack.pop()
            if not stack:
                last_safe = i + 1
    # Truncate to last safe complete object, then close remaining
    truncated = text[:last_safe] if last_safe else text
    # Strip trailing comma before closing
    truncated = truncated.rstrip().rstrip(',')
    closing = ''.join(']' if c == '[' else '}' for c in reversed(stack))
    return truncated + closing


async def invoke_llm(prompt: str, retries: int = 2, model: str | None = None, max_tokens: int = 4096) -> dict[str, Any]:
    """Invoke LLM and return parsed JSON response with retry on timeout/parse failure."""
    last_exc: Exception | None = None
    for attempt in range(retries + 1):
        try:
            llm = get_llm(model=model, max_tokens=max_tokens)
            response = await llm.ainvoke([HumanMessage(content=prompt)])
            return extract_json(response.content)
        except Exception as e:
            last_exc = e
            err_str = str(e)
            if "429" in err_str or "ResourceExhausted" in err_str:
                m = re.search(r"retry_delay\s*\{\s*seconds:\s*(\d+)", err_str)
                wait = int(m.group(1)) + 2 if m else 40
                logger.warning(f"Rate limited (429). Waiting {wait}s before retry {attempt + 1}...")
                await asyncio.sleep(wait)
            elif "504" in err_str or "DeadlineExceeded" in err_str:
                wait = 10 * (attempt + 1)
                logger.warning(f"504 timeout on attempt {attempt + 1}. Waiting {wait}s...")
                await asyncio.sleep(wait)
            elif attempt < retries:
                await asyncio.sleep(2 ** attempt)
            else:
                logger.warning(f"LLM attempt {attempt + 1} failed: {e}")
    logger.error(f"LLM invocation failed after {retries + 1} attempts: {last_exc}")
    raise last_exc
