import logging
from typing import Annotated, Any

import httpx
from fastapi import Depends

from teje.core.config import settings
from teje.stocks.schemas import StockKind, StockSearchResult

logger = logging.getLogger(__name__)

SEARCH_URL = "https://api.openfigi.com/v3/search"
US_COMPOSITE_EXCHANGE = "US"
TIMEOUT_SECONDS = 5.0
MAX_RESULTS = 20
FALLBACK_RETRY_AFTER_SECONDS = 60

KIND_BY_SECURITY_TYPE: dict[tuple[str, str], StockKind] = {
    ("Common Stock", "Common Stock"): StockKind.STOCK,
    ("REIT", "REIT"): StockKind.STOCK,
    ("ADR", "Depositary Receipt"): StockKind.ADR,
    ("ETP", "Mutual Fund"): StockKind.ETF,
}


class OpenFigiError(Exception):
    pass


class OpenFigiTimeout(OpenFigiError):
    pass


class OpenFigiRateLimited(OpenFigiError):
    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__("OpenFIGI rate limit reached")
        self.retry_after_seconds = retry_after_seconds


def parse_retry_after(value: str | None) -> int:
    if value is not None and value.isdigit() and int(value) > 0:
        return int(value)
    return FALLBACK_RETRY_AFTER_SECONDS


def is_foreign_otc_ticker(ticker: str) -> bool:
    return len(ticker) == 5 and ticker[-1] in "FY"


def to_results(rows: list[dict[str, Any]], query: str) -> list[StockSearchResult]:
    by_ticker: dict[str, StockSearchResult] = {}
    for row in rows:
        kind = KIND_BY_SECURITY_TYPE.get(
            (str(row.get("securityType")), str(row.get("securityType2")))
        )
        ticker, name = row.get("ticker"), row.get("name")
        if kind is None or not ticker or not name or ticker in by_ticker:
            continue
        if is_foreign_otc_ticker(ticker):
            continue
        by_ticker[ticker] = StockSearchResult(ticker=ticker, name=name, kind=kind)
    exact_first = sorted(by_ticker.values(), key=lambda result: result.ticker != query)
    return exact_first[:MAX_RESULTS]


class OpenFigiClient:
    def __init__(self, http: httpx.AsyncClient, api_key: str | None) -> None:
        self._http = http
        self._api_key = api_key

    async def search(self, query: str) -> list[StockSearchResult]:
        headers = {"X-OPENFIGI-APIKEY": self._api_key} if self._api_key else {}
        upstream_query = query.upper()
        try:
            response = await self._http.post(
                SEARCH_URL,
                json={"query": upstream_query, "exchCode": US_COMPOSITE_EXCHANGE},
                headers=headers,
                timeout=TIMEOUT_SECONDS,
            )
        except httpx.TimeoutException as error:
            raise OpenFigiTimeout("OpenFIGI timed out") from error
        except httpx.HTTPError as error:
            raise OpenFigiError("OpenFIGI request failed") from error

        if response.status_code == httpx.codes.TOO_MANY_REQUESTS:
            raise OpenFigiRateLimited(parse_retry_after(response.headers.get("Retry-After")))
        if response.status_code != httpx.codes.OK:
            logger.warning("OpenFIGI responded with status %s", response.status_code)
            raise OpenFigiError(f"OpenFIGI responded with status {response.status_code}")
        try:
            rows = response.json()["data"]
        except (ValueError, KeyError, TypeError) as error:
            logger.warning("OpenFIGI returned an unexpected body")
            raise OpenFigiError("OpenFIGI returned an unexpected body") from error
        return to_results(rows, upstream_query)


http_client = httpx.AsyncClient()


def get_openfigi() -> OpenFigiClient:
    api_key = settings.openfigi_api_key
    return OpenFigiClient(http_client, api_key.get_secret_value() if api_key else None)


OpenFigiDep = Annotated[OpenFigiClient, Depends(get_openfigi)]
