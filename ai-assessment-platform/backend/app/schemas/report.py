from pydantic import BaseModel
from typing import List, Dict, Any, Optional


class ReportOut(BaseModel):
    id: str
    submission_id: str
    question_title: str
    language: str
    passed_cases: int
    failed_cases: int
    total_cases: int
    score: float
    test_results: List[Dict[str, Any]]
    ai_feedback: Dict[str, Any]
    code_quality_feedback: Dict[str, Any]
    suggested_solution: Optional[str]
    created_at: str

    model_config = {"from_attributes": True}


class TestReportOut(BaseModel):
    test_id: str
    total_score: float
    reports: List[ReportOut]
