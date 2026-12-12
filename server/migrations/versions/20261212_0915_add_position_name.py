"""add position name

Revision ID: 160ee75affa7
Revises: 07657e989cba
Create Date: 2026-12-12 09:15:27.754894
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "160ee75affa7"
down_revision: str | Sequence[str] | None = "07657e989cba"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("positions", sa.Column("name", sa.String(length=200), nullable=True))


def downgrade() -> None:
    op.drop_column("positions", "name")
