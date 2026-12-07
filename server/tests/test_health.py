from collections.abc import AsyncIterator

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from teje.core.db import get_session
from teje.main import app


async def test_health_reports_database_up(client: AsyncClient) -> None:
    response = await client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": True}


async def test_health_reports_database_down(client: AsyncClient) -> None:
    unreachable = create_async_engine("postgresql+asyncpg://nobody:nobody@127.0.0.1:1/nothing")

    async def broken_session() -> AsyncIterator[AsyncSession]:
        async with AsyncSession(unreachable) as session:
            yield session

    app.dependency_overrides[get_session] = broken_session

    response = await client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"status": "unavailable", "database": False}
