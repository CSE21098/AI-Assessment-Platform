from pydantic import BaseModel, field_validator
from typing import List, Optional, Dict, Any
from enum import Enum


class Difficulty(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


class Language(str, Enum):
    python = "python"
    cpp = "cpp"
    java = "java"
    javascript = "javascript"


class TestStartRequest(BaseModel):
    topics: List[str] = ["array", "string"]

    @field_validator("topics")
    @classmethod
    def validate_topics(cls, v: List[str]) -> List[str]:
        allowed = {"array", "string", "dp", "graph", "tree", "linked_list", "sorting", "binary_search", "stack", "queue", "hash_map", "recursion"}
        for t in v:
            if t not in allowed:
                raise ValueError(f"Invalid topic: {t}")
        return v


class QuestionOut(BaseModel):
    id: str
    title: str
    difficulty: str
    description: str
    constraints: List[str]
    examples: List[Dict[str, Any]]
    expected_complexity: Dict[str, str]
    tags: List[str]
    order_index: int

    model_config = {"from_attributes": True}


class TestOut(BaseModel):
    id: str
    status: str
    difficulty: str
    topics: List[str]
    start_time: str
    questions: List[QuestionOut]

    model_config = {"from_attributes": True}


class RunCodeRequest(BaseModel):
    question_id: str
    code: str
    language: Language

    @field_validator("code")
    @classmethod
    def validate_code_length(cls, v: str) -> str:
        if len(v) > 50_000:
            raise ValueError("Code exceeds maximum length of 50,000 characters")
        return v


class SubmitCodeRequest(BaseModel):
    question_id: str
    code: str
    language: Language
    is_final: bool = False

    @field_validator("code")
    @classmethod
    def validate_code_length(cls, v: str) -> str:
        if len(v) > 50_000:
            raise ValueError("Code exceeds maximum length of 50,000 characters")
        return v


class TestCaseResult(BaseModel):
    input: str
    expected: str
    actual: str
    passed: bool
    execution_time_ms: Optional[float] = None
    error: Optional[str] = None


class RunCodeResponse(BaseModel):
    passed: int
    failed: int
    total: int
    results: List[TestCaseResult]


class FinishTestRequest(BaseModel):
    test_id: str
