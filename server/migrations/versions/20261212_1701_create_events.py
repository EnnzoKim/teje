"""create events

Revision ID: 4a8c53e4c723
Revises: 1f1100af7c4f
Create Date: 2026-12-12 17:01:07.993637
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "4a8c53e4c723"
down_revision: str | Sequence[str] | None = "1f1100af7c4f"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "events",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("position_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=100), nullable=False),
        sa.Column("kind", sa.String(length=10), nullable=False),
        sa.Column("date", sa.Date(), nullable=True),
        sa.Column("precision", sa.String(length=10), nullable=False),
        sa.Column("confirmed", sa.Boolean(), nullable=False),
        sa.Column("memo", sa.String(length=1000), nullable=True),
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
            "(precision = 'unknown') = (date IS NULL)", name=op.f("ck_events_date_matches_unknown")
        ),
        sa.CheckConstraint(
            "kind IN ('earnings', 'event', 'guidance', 'other')", name=op.f("ck_events_kind_valid")
        ),
        sa.CheckConstraint(
            "precision <> 'month' OR EXTRACT(DAY FROM date) = 1",
            name=op.f("ck_events_month_starts_on_first_day"),
        ),
        sa.CheckConstraint(
            "precision <> 'quarter' OR "
            "(EXTRACT(DAY FROM date) = 1 AND EXTRACT(MONTH FROM date) IN (1, 4, 7, 10))",
            name=op.f("ck_events_quarter_starts_on_first_day"),
        ),
        sa.CheckConstraint(
            "precision IN ('day', 'month', 'quarter', 'unknown')",
            name=op.f("ck_events_precision_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["position_id"],
            ["positions.id"],
            name=op.f("fk_events_position_id_positions"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_events")),
    )
    op.create_index(
        op.f("ix_events_position_id_date"), "events", ["position_id", "date"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_events_position_id_date"), table_name="events")
    op.drop_table("events")
