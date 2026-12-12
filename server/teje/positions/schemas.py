from datetime import datetime
from enum import StrEnum
from typing import Annotated
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    StringConstraints,
)


class Conviction(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


Ticker = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=16),
    AfterValidator(str.upper),
    StringConstraints(pattern=r"^[A-Z0-9.\-]+$"),
]


def strip_or_none(value: object) -> object:
    if isinstance(value, str):
        return value.strip() or None
    return value


ThesisBody = Annotated[
    Annotated[str, StringConstraints(max_length=2000)] | None, BeforeValidator(strip_or_none)
]

RequiredThesisBody = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
]

PositionName = Annotated[
    Annotated[str, StringConstraints(max_length=200)] | None, BeforeValidator(strip_or_none)
]


class PositionCreate(BaseModel):
    ticker: Ticker
    name: PositionName = None
    conviction: Conviction
    thesis: ThesisBody = None


class ThesisUpdate(BaseModel):
    thesis: RequiredThesisBody


class PositionFields(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ticker: str
    name: str | None
    conviction: Conviction
    created_at: datetime
    updated_at: datetime


class PositionRead(PositionFields):
    thesis: str | None
