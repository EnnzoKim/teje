import json
from collections.abc import Callable, Iterator
from typing import Any

import httpx
import pytest
from httpx import AsyncClient

from teje.main import app
from teje.stocks.openfigi import OpenFigiClient, get_openfigi
from teje.stocks.router import search_cache

Handler = Callable[[httpx.Request], httpx.Response]


def row(ticker: str, name: str, security_type: str, security_type2: str) -> dict[str, str]:
    return {
        "ticker": ticker,
        "name": name,
        "exchCode": "US",
        "securityType": security_type,
        "securityType2": security_type2,
    }


NVIDIA_ROWS = [
    row("NVDX", "T-REX 2X LNG NVIDIA DLY TRGT", "ETP", "Mutual Fund"),
    row("NVDA", "NVIDIA CORP", "Common Stock", "Common Stock"),
    row("NVDA", "NVIDIA CORP", "Common Stock", "Common Stock"),
    row("NVDA 05/22/10 P10", "May 10 Puts on NVDA US", "Equity Option", "Option"),
    row("TSM", "TAIWAN SEMICONDUCTOR-SP ADR", "ADR", "Depositary Receipt"),
    row("VSPVX", "VANGUARD S&P 500 VAL IDX-INS", "Open-End Fund", "Mutual Fund"),
    row("TSMWF", "TAIWAN SEMICONDUCTOR MANUFAC", "Common Stock", "Common Stock"),
    row("IRDEY", "IREN SPA-UNSPON ADR", "ADR", "Depositary Receipt"),
    row("NVDHF", "LEVERAGE SHARES 3X NVIDIA", "ETP", "Mutual Fund"),
]


@pytest.fixture
def openfigi() -> Iterator[Callable[[Handler], list[httpx.Request]]]:
    search_cache.clear()

    def install(handler: Handler, api_key: str | None = None) -> list[httpx.Request]:
        requests: list[httpx.Request] = []

        def record(request: httpx.Request) -> httpx.Response:
            requests.append(request)
            return handler(request)

        http = httpx.AsyncClient(transport=httpx.MockTransport(record))
        app.dependency_overrides[get_openfigi] = lambda: OpenFigiClient(http, api_key)
        return requests

    yield install
    search_cache.clear()


def ok(rows: list[dict[str, str]]) -> Handler:
    return lambda _: httpx.Response(200, json={"data": rows})


async def test_search_returns_stocks_etfs_and_adrs(client: AsyncClient, openfigi: Any) -> None:
    requests = openfigi(ok(NVIDIA_ROWS))

    response = await client.get("/stocks/search", params={"q": "  nvda "})

    assert response.status_code == 200
    assert response.json() == [
        {"ticker": "NVDA", "name": "NVIDIA CORP", "kind": "stock"},
        {"ticker": "NVDX", "name": "T-REX 2X LNG NVIDIA DLY TRGT", "kind": "etf"},
        {"ticker": "TSM", "name": "TAIWAN SEMICONDUCTOR-SP ADR", "kind": "adr"},
    ]
    assert requests[0].content == b'{"query":"NVDA","exchCode":"US"}'
    assert "x-openfigi-apikey" not in requests[0].headers


async def test_lowercase_ticker_finds_the_stock(client: AsyncClient, openfigi: Any) -> None:
    etf = row("PLTY", "YIELDMAX PLTR OPTION INC ETF", "ETP", "Mutual Fund")
    stock = row("PLTR", "PALANTIR TECHN-A", "Common Stock", "Common Stock")

    def case_sensitive_ticker_match(request: httpx.Request) -> httpx.Response:
        query = json.loads(request.content)["query"]
        return httpx.Response(200, json={"data": [stock, etf] if query == "PLTR" else [etf]})

    openfigi(case_sensitive_ticker_match)

    response = await client.get("/stocks/search", params={"q": "pltr"})

    assert [item["ticker"] for item in response.json()] == ["PLTR", "PLTY"]


async def test_search_sends_api_key_when_configured(client: AsyncClient, openfigi: Any) -> None:
    requests = openfigi(ok([]), api_key="test-key")

    await client.get("/stocks/search", params={"q": "nvidia"})

    assert requests[0].headers["x-openfigi-apikey"] == "test-key"


async def test_search_returns_empty_list_without_matches(
    client: AsyncClient, openfigi: Any
) -> None:
    openfigi(ok([]))

    response = await client.get("/stocks/search", params={"q": "zzzzqqqq"})

    assert response.status_code == 200
    assert response.json() == []


async def test_search_caches_results_per_query(client: AsyncClient, openfigi: Any) -> None:
    requests = openfigi(ok(NVIDIA_ROWS))

    await client.get("/stocks/search", params={"q": "Nvidia"})
    await client.get("/stocks/search", params={"q": " nvidia"})
    await client.get("/stocks/search", params={"q": "tesla"})

    assert len(requests) == 2


async def test_rate_limit_returns_503_with_retry_after(client: AsyncClient, openfigi: Any) -> None:
    requests = openfigi(
        lambda _: httpx.Response(429, headers={"Retry-After": "55"}, text="Too many")
    )

    response = await client.get("/stocks/search", params={"q": "nvidia"})
    await client.get("/stocks/search", params={"q": "nvidia"})

    assert response.status_code == 503
    assert response.headers["retry-after"] == "55"
    assert response.json()["code"] == "upstream_rate_limited"
    assert response.json()["retry_after_seconds"] == 55
    assert len(requests) == 2


async def test_timeout_returns_504(client: AsyncClient, openfigi: Any) -> None:
    def timeout(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    openfigi(timeout)

    response = await client.get("/stocks/search", params={"q": "nvidia"})

    assert response.status_code == 504
    assert response.json()["code"] == "upstream_timeout"


@pytest.mark.parametrize(
    "handler",
    [
        lambda _: httpx.Response(500),
        lambda _: httpx.Response(200, json={"error": "securityType2 must be a valid string."}),
        lambda _: httpx.Response(200, text="not json"),
    ],
)
async def test_upstream_failure_returns_502(
    client: AsyncClient, openfigi: Any, handler: Handler
) -> None:
    openfigi(handler)

    response = await client.get("/stocks/search", params={"q": "nvidia"})

    assert response.status_code == 502
    assert response.json()["code"] == "upstream_error"


@pytest.mark.parametrize("q", ["", "   ", "a" * 51, "nv\x00da"])
async def test_invalid_query_returns_422(client: AsyncClient, openfigi: Any, q: str) -> None:
    requests = openfigi(ok([]))

    response = await client.get("/stocks/search", params={"q": q})

    assert response.status_code == 422
    assert requests == []


async def test_missing_query_returns_422(client: AsyncClient, openfigi: Any) -> None:
    openfigi(ok([]))

    response = await client.get("/stocks/search")

    assert response.status_code == 422
