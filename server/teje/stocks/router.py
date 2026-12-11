from typing import Annotated

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse
from pydantic import StringConstraints

from teje.core.auth import CurrentUserId
from teje.stocks.cache import TtlCache
from teje.stocks.openfigi import (
    OpenFigiDep,
    OpenFigiError,
    OpenFigiRateLimited,
    OpenFigiTimeout,
)
from teje.stocks.schemas import StockSearchError, StockSearchResult

router = APIRouter(prefix="/stocks", tags=["stocks"])

CACHE_TTL_SECONDS = 600
CACHE_MAX_ENTRIES = 500
DEFAULT_RETRY_AFTER_SECONDS = 5

search_cache: TtlCache[list[StockSearchResult]] = TtlCache(CACHE_TTL_SECONDS, CACHE_MAX_ENTRIES)

SearchQuery = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=50, pattern=r"^[^\x00-\x1f\x7f]+$"
    ),
    Query(description="Ticker or company name"),
]


def failure(status_code: int, error: StockSearchError) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=error.model_dump(),
        headers={"Retry-After": str(error.retry_after_seconds)},
    )


@router.get(
    "/search",
    response_model=list[StockSearchResult],
    responses={status: {"model": StockSearchError} for status in (502, 503, 504)},
)
async def search_stocks(
    q: SearchQuery, openfigi: OpenFigiDep, _: CurrentUserId
) -> list[StockSearchResult] | JSONResponse:
    key = " ".join(q.casefold().split())
    cached = search_cache.get(key)
    if cached is not None:
        return cached
    try:
        results = await openfigi.search(q)
    except OpenFigiRateLimited as error:
        return failure(
            503,
            StockSearchError(
                code="upstream_rate_limited",
                message="Stock search is busy. Try again shortly.",
                retry_after_seconds=error.retry_after_seconds,
            ),
        )
    except OpenFigiTimeout:
        return failure(
            504,
            StockSearchError(
                code="upstream_timeout",
                message="Stock search took too long. Try again shortly.",
                retry_after_seconds=DEFAULT_RETRY_AFTER_SECONDS,
            ),
        )
    except OpenFigiError:
        return failure(
            502,
            StockSearchError(
                code="upstream_error",
                message="Stock search is unavailable. Try again shortly.",
                retry_after_seconds=DEFAULT_RETRY_AFTER_SECONDS,
            ),
        )
    search_cache.set(key, results)
    return results
