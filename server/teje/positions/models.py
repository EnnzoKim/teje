from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from teje.core.db import Base
from teje.core.ids import uuid7


class Position(Base):
    __tablename__ = "positions"
    __table_args__ = (
        UniqueConstraint("user_id", "ticker"),
        CheckConstraint("quantity >= 0", name="quantity_non_negative"),
        CheckConstraint(
            "(quantity > 0 AND avg_cost > 0) OR (quantity = 0 AND avg_cost = 0)",
            name="avg_cost_matches_quantity",
        ),
        CheckConstraint("target_weight > 0 AND target_weight <= 100", name="target_weight_range"),
        CheckConstraint("tolerance >= 0", name="tolerance_non_negative"),
        CheckConstraint(
            "(target_weight IS NULL) = (tolerance IS NULL)",
            name="target_weight_tolerance_together",
        ),
        CheckConstraint("conviction IN ('low', 'medium', 'high')", name="conviction_valid"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid7)
    user_id: Mapped[UUID]
    ticker: Mapped[str] = mapped_column(String(16))
    name: Mapped[str | None] = mapped_column(String(200))
    quantity: Mapped[Decimal] = mapped_column(Numeric(20, 8))
    avg_cost: Mapped[Decimal] = mapped_column(Numeric(20, 6))
    target_weight: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    tolerance: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    conviction: Mapped[str] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Thesis(Base):
    __tablename__ = "theses"
    __table_args__ = (Index(None, "position_id", "created_at"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid7)
    position_id: Mapped[UUID] = mapped_column(ForeignKey("positions.id", ondelete="CASCADE"))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
