import datetime as dt
from typing import Any
from uuid import UUID, uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from teje.events.models import Event


async def create_position(client: AsyncClient, ticker: str = "IREN") -> str:
    response = await client.post("/positions", json={"ticker": ticker, "conviction": "high"})
    assert response.status_code == 201
    return str(response.json()["id"])


@pytest.mark.parametrize(
    ("fields", "constraint"),
    [
        ({"kind": "dividend"}, "kind_valid"),
        ({"precision": "week"}, "precision_valid"),
        ({"precision": "unknown"}, "date_matches_unknown"),
        ({"date": None}, "date_matches_unknown"),
        ({"precision": "month"}, "month_starts_on_first_day"),
        ({"precision": "quarter"}, "quarter_starts_on_first_day"),
        ({"precision": "quarter", "date": dt.date(2027, 2, 1)}, "quarter_starts_on_first_day"),
    ],
)
async def test_database_rejects_invalid_event(
    client: AsyncClient, session: AsyncSession, fields: dict[str, Any], constraint: str
) -> None:
    position_id = UUID(await create_position(client))
    values: dict[str, Any] = {
        "title": "t",
        "kind": "other",
        "date": dt.date(2027, 2, 17),
        "precision": "day",
        "confirmed": True,
        **fields,
    }
    session.add(Event(position_id=position_id, **values))

    with pytest.raises(IntegrityError, match=f"ck_events_{constraint}"):
        await session.flush()


async def test_event_requires_existing_position(session: AsyncSession) -> None:
    session.add(
        Event(
            position_id=uuid4(),
            title="orphan",
            kind="other",
            date=None,
            precision="unknown",
            confirmed=True,
        )
    )

    with pytest.raises(IntegrityError, match="fk_events_position_id_positions"):
        await session.flush()
