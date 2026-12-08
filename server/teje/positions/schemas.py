from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Annotated
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    PlainSerializer,
    StringConstraints,
)


class Conviction(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


def plain_decimal(value: Decimal) -> str:
    text = format(value, "f")
    return text.rstrip("0").rstrip(".") if "." in text else text


PlainDecimal = Annotated[Decimal, PlainSerializer(plain_decimal, return_type=str, when_used="json")]

Ticker = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=16),
    AfterValidator(str.upper),
    StringConstraints(pattern=r"^[A-Z0-9.\-]+$"),
]


class PositionCreate(BaseModel):
    ticker: Ticker
    quantity: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    avg_cost: Decimal = Field(gt=0, max_digits=20, decimal_places=6)
    target_weight: Decimal = Field(gt=0, le=100, max_digits=5, decimal_places=2)
    tolerance: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)
    conviction: Conviction


class PositionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ticker: str
    quantity: PlainDecimal
    avg_cost: PlainDecimal
    target_weight: PlainDecimal
    tolerance: PlainDecimal
    conviction: Conviction
    created_at: datetime
    updated_at: datetime


class PositionWithWeight(PositionRead):
    current_weight: PlainDecimal
