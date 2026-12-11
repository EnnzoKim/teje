"""create theses

Revision ID: 07657e989cba
Revises: df569215d84a
Create Date: 2026-12-11 23:45:31.011813
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "07657e989cba"
down_revision: str | Sequence[str] | None = "df569215d84a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "theses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("position_id", sa.Uuid(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["position_id"],
            ["positions.id"],
            name=op.f("fk_theses_position_id_positions"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_theses")),
    )
    op.create_index(
        op.f("ix_theses_position_id_created_at"),
        "theses",
        ["position_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_theses_position_id_created_at"), table_name="theses")
    op.drop_table("theses")
