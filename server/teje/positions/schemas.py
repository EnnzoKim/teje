from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    PlainSerializer,
    StringConstraints,
    model_validator,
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
    quantity: Decimal = Field(ge=0, max_digits=20, decimal_places=8)
    avg_cost: Decimal = Field(ge=0, max_digits=20, decimal_places=6)
    target_weight: Decimal | None = Field(
        default=None, gt=0, le=100, max_digits=5, decimal_places=2
    )
    tolerance: Decimal | None = Field(default=None, ge=0, le=100, max_digits=5, decimal_places=2)
    conviction: Conviction
    thesis: ThesisBody = None

    @model_validator(mode="after")
    def avg_cost_matches_quantity(self) -> Self:
        if self.quantity > 0 and self.avg_cost == 0:
            raise ValueError("avg_cost must be greater than 0 when quantity is greater than 0")
        if self.quantity == 0 and self.avg_cost != 0:
            raise ValueError("avg_cost must be 0 when quantity is 0")
        return self

    @model_validator(mode="after")
    def target_weight_and_tolerance_together(self) -> Self:
        if (self.target_weight is None) != (self.tolerance is None):
            raise ValueError(
                "target_weight and tolerance must be provided together or both omitted"
            )
        return self


class ThesisUpdate(BaseModel):
    thesis: RequiredThesisBody


class PositionFields(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ticker: str
    name: str | None
    quantity: PlainDecimal
    avg_cost: PlainDecimal
    target_weight: PlainDecimal | None
    tolerance: PlainDecimal | None
    conviction: Conviction
    created_at: datetime
    updated_at: datetime


class PositionRead(PositionFields):
    thesis: str | None


class PositionWithWeight(PositionRead):
    current_weight: PlainDecimal
