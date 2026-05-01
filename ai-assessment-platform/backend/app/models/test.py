import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text, JSON, Float, Boolean, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class TestStatus(str, enum.Enum):
    active = "active"
    completed = "completed"
    expired = "expired"


class Test(Base):
    __tablename__ = "tests"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    start_time = Column(DateTime, default=datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    score = Column(Float, default=0.0)
    status = Column(SAEnum(TestStatus), default=TestStatus.active)
    difficulty = Column(String(20), default="medium")
    topics = Column(JSON, default=list)

    user = relationship("User", back_populates="tests")
    questions = relationship("Question", back_populates="test", cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    test_id = Column(UUID(as_uuid=True), ForeignKey("tests.id"), nullable=False)
    title = Column(String(500), nullable=False)
    difficulty = Column(String(20), default="medium")
    description = Column(Text, nullable=False)
    constraints = Column(JSON, default=list)
    examples = Column(JSON, default=list)
    expected_complexity = Column(JSON, default=dict)
    tags = Column(JSON, default=list)
    order_index = Column(Integer, default=0)

    test = relationship("Test", back_populates="questions")
    submissions = relationship("Submission", back_populates="question", cascade="all, delete-orphan")
    test_cases = relationship("TestCase", back_populates="question", cascade="all, delete-orphan")
    issues = relationship("Issue", back_populates="question")


class TestCase(Base):
    __tablename__ = "test_cases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    input_data = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)
    is_sample = Column(Boolean, default=False)
    is_hidden = Column(Boolean, default=False)
    case_type = Column(String(50), default="normal")  # normal, edge, large

    question = relationship("Question", back_populates="test_cases")
