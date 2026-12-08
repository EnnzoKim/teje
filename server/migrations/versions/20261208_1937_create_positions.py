"""create positions

Revision ID: 29567449d02f
Revises:
Create Date: 2026-12-08 19:37:48.135132
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "29567449d02f"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "positions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("ticker", sa.String(length=16), nullable=False),
        sa.Column("quantity", sa.Numeric(precision=20, scale=8), nullable=False),
        sa.Column("avg_cost", sa.Numeric(precision=20, scale=6), nullable=False),
        sa.Column("target_weight", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("tolerance", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("conviction", sa.String(length=10), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "conviction IN ('low', 'medium', 'high')", name=op.f("ck_positions_conviction_valid")
        ),
        sa.CheckConstraint("avg_cost > 0", name=op.f("ck_positions_avg_cost_positive")),
        sa.CheckConstraint("quantity > 0", name=op.f("ck_positions_quantity_positive")),
        sa.CheckConstraint(
            "target_weight > 0 AND target_weight <= 100",
            name=op.f("ck_positions_target_weight_range"),
        ),
        sa.CheckConstraint("tolerance >= 0", name=op.f("ck_positions_tolerance_non_negative")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_positions")),
        sa.UniqueConstraint("user_id", "ticker", name=op.f("uq_positions_user_id_ticker")),
    )


def downgrade() -> None:
    op.drop_table("positions")
