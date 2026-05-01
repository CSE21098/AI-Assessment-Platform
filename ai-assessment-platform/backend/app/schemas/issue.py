from pydantic import BaseModel, field_validator
from typing import Optional
import uuid
from app.models.issue import IssueType, IssueStatus


class IssueCreate(BaseModel):
    question_id: Optional[str] = None
    issue_type: IssueType
    description: str

    @field_validator("question_id")
    @classmethod
    def validate_uuid(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v.strip() == "":
            return None
        try:
            uuid.UUID(v)
        except ValueError:
            raise ValueError("question_id must be a valid UUID (copy it from the question page)")
        return v

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError("Description must be at least 10 characters")
        if len(v) > 2000:
            raise ValueError("Description must not exceed 2000 characters")
        return v.strip()


class IssueOut(BaseModel):
    id: str
    user_id: str
    question_id: Optional[str]
    issue_type: str
    description: str
    status: str
    admin_comment: Optional[str]
    created_at: str

    model_config = {"from_attributes": True}


class IssueUpdate(BaseModel):
    status: IssueStatus
    admin_comment: Optional[str] = None
