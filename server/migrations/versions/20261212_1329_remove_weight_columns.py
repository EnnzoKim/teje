"""remove weight columns

Revision ID: 1f1100af7c4f
Revises: 160ee75affa7
Create Date: 2026-12-12 13:29:46.618917
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "1f1100af7c4f"
down_revision: str | Sequence[str] | None = "160ee75affa7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


CHECKS = {
    "quantity_non_negative": "quantity >= 0",
    "avg_cost_matches_quantity": (
        "(quantity > 0 AND avg_cost > 0) OR (quantity = 0 AND avg_cost = 0)"
    ),
    "target_weight_range": "target_weight > 0 AND target_weight <= 100",
    "tolerance_non_negative": "tolerance >= 0",
    "target_weight_tolerance_together": "(target_weight IS NULL) = (tolerance IS NULL)",
}


def upgrade() -> None:
    for name in CHECKS:
        op.drop_constraint(op.f(f"ck_positions_{name}"), "positions", type_="check")
    op.drop_column("positions", "tolerance")
    op.drop_column("positions", "target_weight")
    op.drop_column("positions", "avg_cost")
    op.drop_column("positions", "quantity")


def downgrade() -> None:
    op.add_column(
        "positions",
        sa.Column(
            "quantity", sa.Numeric(precision=20, scale=8), server_default="0", nullable=False
        ),
    )
    op.add_column(
        "positions",
        sa.Column(
            "avg_cost", sa.Numeric(precision=20, scale=6), server_default="0", nullable=False
        ),
    )
    op.add_column(
        "positions", sa.Column("target_weight", sa.Numeric(precision=5, scale=2), nullable=True)
    )
    op.add_column(
        "positions", sa.Column("tolerance", sa.Numeric(precision=5, scale=2), nullable=True)
    )
    op.alter_column("positions", "quantity", server_default=None)
    op.alter_column("positions", "avg_cost", server_default=None)
    for name, condition in CHECKS.items():
        op.create_check_constraint(op.f(f"ck_positions_{name}"), "positions", condition)
