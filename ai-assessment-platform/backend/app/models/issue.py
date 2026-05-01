import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class IssueType(str, enum.Enum):
    incorrect_question = "incorrect_question"
    wrong_expected_output = "wrong_expected_output"
    evaluation_error = "evaluation_error"
    unclear_question = "unclear_question"
    system_bug = "system_bug"
    feature_request = "feature_request"
    other = "other"


class IssueStatus(str, enum.Enum):
    open = "open"
    in_review = "in_review"
    resolved = "resolved"
    rejected = "rejected"


class Issue(Base):
    __tablename__ = "issues"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=True)
    issue_type = Column(SAEnum(IssueType), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(SAEnum(IssueStatus), default=IssueStatus.open)
    admin_comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="issues")
    question = relationship("Question", back_populates="issues")
