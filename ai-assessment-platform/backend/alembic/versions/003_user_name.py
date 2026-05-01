"""Add name to users

Revision ID: 003_user_name
Revises: 002_question_difficulty
Create Date: 2024-01-03 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "003_user_name"
down_revision = "002_question_difficulty"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("name", sa.String(255), nullable=True))


def downgrade():
    op.drop_column("users", "name")
