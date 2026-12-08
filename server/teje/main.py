from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from teje.core import health
from teje.core.db import engine
from teje.positions.router import router as positions_router


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


app = FastAPI(title="Teje API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(positions_router)
