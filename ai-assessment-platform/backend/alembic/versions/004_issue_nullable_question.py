"""Make issue question_id nullable and add new issue types

Revision ID: 004_issue_nullable_question
Revises: 003_user_name
Create Date: 2024-01-04 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "004_issue_nullable_question"
down_revision = "003_user_name"
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column("issues", "question_id", nullable=True)
    # Add new enum values to the issuetype enum
    op.execute("ALTER TYPE issuetype ADD VALUE IF NOT EXISTS 'feature_request'")
    op.execute("ALTER TYPE issuetype ADD VALUE IF NOT EXISTS 'other'")


def downgrade():
    op.alter_column("issues", "question_id", nullable=False)
