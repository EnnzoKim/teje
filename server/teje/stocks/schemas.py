from enum import StrEnum
from typing import Literal

from pydantic import BaseModel


class StockKind(StrEnum):
    STOCK = "stock"
    ETF = "etf"
    ADR = "adr"


class StockSearchResult(BaseModel):
    ticker: str
    name: str
    kind: StockKind


class StockSearchError(BaseModel):
    code: Literal["upstream_rate_limited", "upstream_timeout", "upstream_error"]
    message: str
    retry_after_seconds: int
