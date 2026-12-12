import datetime as dt
from enum import StrEnum
from typing import Annotated, Self
from uuid import UUID

from pydantic import BaseModel, BeforeValidator, ConfigDict, StringConstraints, model_validator

from teje.positions.schemas import strip_or_none


class EventKind(StrEnum):
    EARNINGS = "earnings"
    EVENT = "event"
    GUIDANCE = "guidance"
    OTHER = "other"


class EventPrecision(StrEnum):
    DAY = "day"
    MONTH = "month"
    QUARTER = "quarter"
    UNKNOWN = "unknown"


EventTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]

EventMemo = Annotated[
    Annotated[str, StringConstraints(max_length=1000)] | None, BeforeValidator(strip_or_none)
]

REQUIRED_WHEN_SENT = ("title", "kind", "precision", "confirmed")


def period_start(date: dt.date | None, precision: EventPrecision) -> dt.date | None:
    if precision is EventPrecision.UNKNOWN:
        if date is not None:
            raise ValueError("date must be empty when precision is unknown")
        return None
    if date is None:
        raise ValueError("date is required unless precision is unknown")
    if precision is EventPrecision.MONTH:
        return date.replace(day=1)
    if precision is EventPrecision.QUARTER:
        return date.replace(month=(date.month - 1) // 3 * 3 + 1, day=1)
    return date


class EventCreate(BaseModel):
    title: EventTitle
    kind: EventKind
    date: dt.date | None = None
    precision: EventPrecision
    confirmed: bool = True
    memo: EventMemo = None

    @model_validator(mode="after")
    def date_starts_its_period(self) -> Self:
        self.date = period_start(self.date, self.precision)
        return self


class EventUpdate(BaseModel):
    title: EventTitle | None = None
    kind: EventKind | None = None
    date: dt.date | None = None
    precision: EventPrecision | None = None
    confirmed: bool | None = None
    memo: EventMemo = None

    @model_validator(mode="after")
    def sent_fields_are_not_null(self) -> Self:
        for field in REQUIRED_WHEN_SENT:
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    position_id: UUID
    title: str
    kind: EventKind
    date: dt.date | None
    precision: EventPrecision
    confirmed: bool
    memo: str | None
    created_at: dt.datetime
    updated_at: dt.datetime
