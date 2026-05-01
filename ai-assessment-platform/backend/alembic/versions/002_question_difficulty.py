"""Add difficulty to questions

Revision ID: 002_question_difficulty
Revises: 001_initial
Create Date: 2024-01-02 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "002_question_difficulty"
down_revision = "001_initial"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "questions",
        sa.Column("difficulty", sa.String(20), server_default="medium", nullable=False),
    )


def downgrade():
    op.drop_column("questions", "difficulty")
