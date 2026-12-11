"""allow positions without quantity

Revision ID: 394a9a499768
Revises: 29567449d02f
Create Date: 2026-12-11 21:56:28.606451
"""

from collections.abc import Sequence

from alembic import op

revision: str = "394a9a499768"
down_revision: str | Sequence[str] | None = "29567449d02f"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f("ck_positions_quantity_positive"), "positions", type_="check")
    op.drop_constraint(op.f("ck_positions_avg_cost_positive"), "positions", type_="check")
    op.create_check_constraint(
        op.f("ck_positions_quantity_non_negative"), "positions", "quantity >= 0"
    )
    op.create_check_constraint(
        op.f("ck_positions_avg_cost_matches_quantity"),
        "positions",
        "(quantity > 0 AND avg_cost > 0) OR (quantity = 0 AND avg_cost = 0)",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_positions_avg_cost_matches_quantity"), "positions", type_="check")
    op.drop_constraint(op.f("ck_positions_quantity_non_negative"), "positions", type_="check")
    op.create_check_constraint(op.f("ck_positions_quantity_positive"), "positions", "quantity > 0")
    op.create_check_constraint(op.f("ck_positions_avg_cost_positive"), "positions", "avg_cost > 0")
