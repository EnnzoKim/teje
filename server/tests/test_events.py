import datetime as dt
from typing import Any
from uuid import UUID, uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from teje.events.models import Event
from teje.positions.models import Position


def payload(**overrides: Any) -> dict[str, Any]:
    return {
        "title": "4분기 실적 발표",
        "kind": "earnings",
        "date": "2027-02-17",
        "precision": "day",
        **overrides,
    }


async def create_position(client: AsyncClient, ticker: str = "IREN") -> str:
    response = await client.post("/positions", json={"ticker": ticker, "conviction": "high"})
    assert response.status_code == 201
    return str(response.json()["id"])


async def create_event(client: AsyncClient, position_id: str, **overrides: Any) -> dict[str, Any]:
    response = await client.post(f"/positions/{position_id}/events", json=payload(**overrides))
    assert response.status_code == 201
    body: dict[str, Any] = response.json()
    return body


async def other_users_event(session: AsyncSession) -> Event:
    position = Position(user_id=uuid4(), ticker="OTHER", conviction="high")
    session.add(position)
    await session.flush()
    event = Event(
        position_id=position.id,
        title="theirs",
        kind="other",
        date=dt.date(2027, 1, 1),
        precision="day",
        confirmed=True,
    )
    session.add(event)
    await session.flush()
    return event


async def count_events(session: AsyncSession, position_id: str | UUID) -> int:
    rows = await session.execute(
        select(func.count()).select_from(Event).where(Event.position_id == UUID(str(position_id)))
    )
    return rows.scalar_one()


async def test_create_event_returns_event(client: AsyncClient) -> None:
    position_id = await create_position(client)

    response = await client.post(
        f"/positions/{position_id}/events",
        json=payload(title="  4분기 실적 발표 ", memo="  컨퍼런스 콜 \n", confirmed=False),
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {
        "id",
        "position_id",
        "title",
        "kind",
        "date",
        "precision",
        "confirmed",
        "memo",
        "created_at",
        "updated_at",
    }
    assert body["position_id"] == position_id
    assert body["title"] == "4분기 실적 발표"
    assert body["kind"] == "earnings"
    assert body["date"] == "2027-02-17"
    assert body["precision"] == "day"
    assert body["confirmed"] is False
    assert body["memo"] == "컨퍼런스 콜"


async def test_create_event_defaults_to_confirmed_without_memo(client: AsyncClient) -> None:
    event = await create_event(client, await create_position(client))

    assert event["confirmed"] is True
    assert event["memo"] is None


@pytest.mark.parametrize(
    ("date", "precision", "stored"),
    [
        ("2027-02-17", "day", "2027-02-17"),
        ("2027-02-17", "month", "2027-02-01"),
        ("2027-02-01", "month", "2027-02-01"),
        ("2027-02-17", "quarter", "2027-01-01"),
        ("2027-06-30", "quarter", "2027-04-01"),
        ("2027-07-01", "quarter", "2027-07-01"),
        ("2027-12-31", "quarter", "2027-10-01"),
        (None, "unknown", None),
    ],
)
async def test_create_event_stores_first_day_of_period(
    client: AsyncClient, date: str | None, precision: str, stored: str | None
) -> None:
    event = await create_event(
        client, await create_position(client), date=date, precision=precision
    )

    assert event["date"] == stored
    assert event["precision"] == precision


async def test_create_event_accepts_unknown_without_date_key(client: AsyncClient) -> None:
    position_id = await create_position(client)
    body = payload(precision="unknown")
    del body["date"]

    response = await client.post(f"/positions/{position_id}/events", json=body)

    assert response.status_code == 201
    assert response.json()["date"] is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"precision": "unknown"},
        {"date": None},
        {"date": None, "precision": "month"},
        {"date": None, "precision": "quarter"},
        {"date": "2027-02-30"},
        {"date": "2027-02"},
        {"precision": "week"},
        {"kind": "dividend"},
        {"title": ""},
        {"title": " \n "},
        {"title": "가" * 101},
        {"memo": "가" * 1001},
        {"confirmed": None},
    ],
)
async def test_create_event_rejects_invalid_input(
    client: AsyncClient, session: AsyncSession, overrides: dict[str, Any]
) -> None:
    position_id = await create_position(client)

    response = await client.post(f"/positions/{position_id}/events", json=payload(**overrides))

    assert response.status_code == 422
    assert await count_events(session, position_id) == 0


async def test_title_and_memo_limits_apply_after_trimming(client: AsyncClient) -> None:
    event = await create_event(
        client,
        await create_position(client),
        title="  " + "가" * 100 + " ",
        memo="\n" + "나" * 1000 + "  ",
    )

    assert event["title"] == "가" * 100
    assert event["memo"] == "나" * 1000


@pytest.mark.parametrize("memo", ["", " \n\t "])
async def test_blank_memo_is_stored_as_null(client: AsyncClient, memo: str) -> None:
    event = await create_event(client, await create_position(client), memo=memo)

    assert event["memo"] is None


async def test_list_events_orders_by_date_with_unknown_last(client: AsyncClient) -> None:
    position_id = await create_position(client)
    other_position_id = await create_position(client, ticker="NBIS")
    await create_event(client, other_position_id, title="other position")
    await create_event(client, position_id, title="unknown 1", date=None, precision="unknown")
    await create_event(client, position_id, title="march", date="2027-03-10")
    await create_event(client, position_id, title="q1", date="2027-02-01", precision="quarter")
    await create_event(client, position_id, title="past", date="2020-05-05")
    await create_event(client, position_id, title="january first", date="2027-01-01")
    await create_event(client, position_id, title="unknown 2", date=None, precision="unknown")
    await create_event(client, position_id, title="january", date="2027-01-20", precision="month")

    response = await client.get(f"/positions/{position_id}/events")

    assert response.status_code == 200
    assert [event["title"] for event in response.json()] == [
        "past",
        "q1",
        "january first",
        "january",
        "march",
        "unknown 1",
        "unknown 2",
    ]


async def test_list_events_is_empty_without_events(client: AsyncClient) -> None:
    response = await client.get(f"/positions/{await create_position(client)}/events")

    assert response.status_code == 200
    assert response.json() == []


async def test_update_event_changes_only_sent_fields(client: AsyncClient) -> None:
    position_id = await create_position(client)
    event = await create_event(client, position_id, memo="memo")

    response = await client.patch(
        f"/events/{event['id']}", json={"title": "  새 제목 ", "confirmed": False}
    )

    assert response.status_code == 200
    expected = {**event, "title": "새 제목", "confirmed": False}
    assert {**response.json(), "updated_at": None} == {**expected, "updated_at": None}
    assert (await client.get(f"/positions/{position_id}/events")).json() == [response.json()]


async def test_update_event_with_empty_body_changes_nothing(client: AsyncClient) -> None:
    event = await create_event(client, await create_position(client), memo="memo")

    response = await client.patch(f"/events/{event['id']}", json={})

    assert response.status_code == 200
    assert response.json() == event


@pytest.mark.parametrize(
    ("changes", "date", "precision"),
    [
        ({"precision": "month"}, "2027-02-01", "month"),
        ({"precision": "quarter"}, "2027-01-01", "quarter"),
        ({"precision": "unknown"}, None, "unknown"),
        ({"precision": "unknown", "date": None}, None, "unknown"),
        ({"date": "2027-08-09"}, "2027-08-09", "day"),
        ({"date": "2027-08-09", "precision": "quarter"}, "2027-07-01", "quarter"),
    ],
)
async def test_update_event_normalizes_date_for_resulting_precision(
    client: AsyncClient, changes: dict[str, Any], date: str | None, precision: str
) -> None:
    event = await create_event(client, await create_position(client))

    response = await client.patch(f"/events/{event['id']}", json=changes)

    assert response.status_code == 200
    assert response.json()["date"] == date
    assert response.json()["precision"] == precision


async def test_update_event_date_follows_stored_precision(client: AsyncClient) -> None:
    event = await create_event(client, await create_position(client), precision="month")

    response = await client.patch(f"/events/{event['id']}", json={"date": "2027-09-25"})

    assert response.status_code == 200
    assert response.json()["date"] == "2027-09-01"


async def test_update_unknown_event_with_date_and_precision(client: AsyncClient) -> None:
    event = await create_event(
        client, await create_position(client), date=None, precision="unknown"
    )

    response = await client.patch(
        f"/events/{event['id']}", json={"date": "2027-09-25", "precision": "day"}
    )

    assert response.status_code == 200
    assert response.json()["date"] == "2027-09-25"


@pytest.mark.parametrize(
    ("initial", "changes"),
    [
        ({}, {"date": None}),
        ({}, {"precision": "unknown", "date": "2027-03-01"}),
        ({"date": None, "precision": "unknown"}, {"precision": "day"}),
        ({"date": None, "precision": "unknown"}, {"date": "2027-03-01"}),
        ({}, {"title": None}),
        ({}, {"title": "  "}),
        ({}, {"kind": None}),
        ({}, {"kind": "dividend"}),
        ({}, {"precision": None}),
        ({}, {"confirmed": None}),
        ({}, {"memo": "가" * 1001}),
    ],
)
async def test_update_event_rejects_invalid_result(
    client: AsyncClient, initial: dict[str, Any], changes: dict[str, Any]
) -> None:
    position_id = await create_position(client)
    event = await create_event(client, position_id, **initial)

    response = await client.patch(f"/events/{event['id']}", json=changes)

    assert response.status_code == 422
    assert (await client.get(f"/positions/{position_id}/events")).json() == [event]


async def test_update_event_can_clear_memo(client: AsyncClient) -> None:
    event = await create_event(client, await create_position(client), memo="memo")

    cleared = await client.patch(f"/events/{event['id']}", json={"memo": None})
    blank = await client.patch(f"/events/{event['id']}", json={"memo": "  "})

    assert cleared.status_code == 200
    assert cleared.json()["memo"] is None
    assert blank.json()["memo"] is None


async def test_delete_event_removes_only_that_event(client: AsyncClient) -> None:
    position_id = await create_position(client)
    kept = await create_event(client, position_id, title="kept")
    event = await create_event(client, position_id, title="gone")

    response = await client.delete(f"/events/{event['id']}")

    assert response.status_code == 204
    assert response.content == b""
    assert (await client.get(f"/positions/{position_id}/events")).json() == [kept]
    assert (await client.delete(f"/events/{event['id']}")).status_code == 404
    assert (await client.patch(f"/events/{event['id']}", json={"title": "x"})).status_code == 404


async def test_deleting_position_deletes_its_events(
    client: AsyncClient, session: AsyncSession
) -> None:
    position_id = await create_position(client)
    other_position_id = await create_position(client, ticker="NBIS")
    await create_event(client, position_id)
    await create_event(client, position_id, date=None, precision="unknown")
    await create_event(client, other_position_id)

    response = await client.delete(f"/positions/{position_id}")

    assert response.status_code == 204
    assert await count_events(session, position_id) == 0
    assert await count_events(session, other_position_id) == 1
    assert (await client.get(f"/positions/{position_id}/events")).status_code == 404


async def test_missing_position_or_event_returns_not_found(client: AsyncClient) -> None:
    missing = uuid4()

    assert (await client.get(f"/positions/{missing}/events")).status_code == 404
    assert (await client.post(f"/positions/{missing}/events", json=payload())).status_code == 404
    assert (await client.patch(f"/events/{missing}", json={"title": "x"})).status_code == 404
    assert (await client.delete(f"/events/{missing}")).status_code == 404


async def test_other_users_events_return_not_found(
    client: AsyncClient, session: AsyncSession
) -> None:
    theirs = await other_users_event(session)

    listed = await client.get(f"/positions/{theirs.position_id}/events")
    created = await client.post(f"/positions/{theirs.position_id}/events", json=payload())
    updated = await client.patch(f"/events/{theirs.id}", json={"title": "mine"})
    deleted = await client.delete(f"/events/{theirs.id}")

    assert [r.status_code for r in (listed, created, updated, deleted)] == [404, 404, 404, 404]
    await session.refresh(theirs)
    assert theirs.title == "theirs"
    assert await count_events(session, theirs.position_id) == 1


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
