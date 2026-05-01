import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text, JSON, Float, Boolean, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class SubmissionStatus(str, enum.Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    error = "error"


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    code = Column(Text, nullable=False)
    language = Column(String(50), nullable=False)
    passed_cases = Column(Integer, default=0)
    failed_cases = Column(Integer, default=0)
    total_cases = Column(Integer, default=0)
    score = Column(Float, default=0.0)
    status = Column(SAEnum(SubmissionStatus), default=SubmissionStatus.pending)
    execution_time_ms = Column(Float, nullable=True)
    is_final = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    question = relationship("Question", back_populates="submissions")
    report = relationship("Report", back_populates="submission", uselist=False, cascade="all, delete-orphan")


class Report(Base):
    __tablename__ = "reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    submission_id = Column(UUID(as_uuid=True), ForeignKey("submissions.id"), nullable=False)
    ai_feedback = Column(JSON, default=dict)
    code_quality_feedback = Column(JSON, default=dict)
    suggested_solution = Column(Text, nullable=True)
    test_results = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)

    submission = relationship("Submission", back_populates="report")
