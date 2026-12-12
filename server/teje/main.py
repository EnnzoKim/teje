from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from teje.core import health
from teje.core.db import engine
from teje.events.router import router as events_router
from teje.positions.router import router as positions_router
from teje.stocks.openfigi import http_client
from teje.stocks.router import router as stocks_router


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()
    await http_client.aclose()


app = FastAPI(title="Teje API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(positions_router)
app.include_router(events_router)
app.include_router(stocks_router)
