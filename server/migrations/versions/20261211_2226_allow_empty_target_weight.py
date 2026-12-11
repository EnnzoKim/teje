"""allow empty target weight

Revision ID: df569215d84a
Revises: 394a9a499768
Create Date: 2026-12-11 22:26:13.181626
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "df569215d84a"
down_revision: str | Sequence[str] | None = "394a9a499768"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column(
        "positions", "target_weight", existing_type=sa.Numeric(precision=5, scale=2), nullable=True
    )
    op.alter_column(
        "positions", "tolerance", existing_type=sa.Numeric(precision=5, scale=2), nullable=True
    )
    op.create_check_constraint(
        op.f("ck_positions_target_weight_tolerance_together"),
        "positions",
        "(target_weight IS NULL) = (tolerance IS NULL)",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_positions_target_weight_tolerance_together"), "positions", type_="check"
    )
    op.alter_column(
        "positions", "tolerance", existing_type=sa.Numeric(precision=5, scale=2), nullable=False
    )
    op.alter_column(
        "positions", "target_weight", existing_type=sa.Numeric(precision=5, scale=2), nullable=False
    )
