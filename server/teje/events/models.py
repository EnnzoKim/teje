import datetime as dt
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from teje.core.db import Base
from teje.core.ids import uuid7


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        Index(None, "position_id", "date"),
        CheckConstraint("kind IN ('earnings', 'event', 'guidance', 'other')", name="kind_valid"),
        CheckConstraint(
            "precision IN ('day', 'month', 'quarter', 'unknown')", name="precision_valid"
        ),
        CheckConstraint("(precision = 'unknown') = (date IS NULL)", name="date_matches_unknown"),
        CheckConstraint(
            "precision <> 'month' OR EXTRACT(DAY FROM date) = 1", name="month_starts_on_first_day"
        ),
        CheckConstraint(
            "precision <> 'quarter' OR "
            "(EXTRACT(DAY FROM date) = 1 AND EXTRACT(MONTH FROM date) IN (1, 4, 7, 10))",
            name="quarter_starts_on_first_day",
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid7)
    position_id: Mapped[UUID] = mapped_column(ForeignKey("positions.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(100))
    kind: Mapped[str] = mapped_column(String(10))
    date: Mapped[dt.date | None] = mapped_column(Date)
    precision: Mapped[str] = mapped_column(String(10))
    confirmed: Mapped[bool] = mapped_column(Boolean)
    memo: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
