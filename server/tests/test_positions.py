from datetime import UTC, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID, uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from teje.positions.models import Position, Thesis


def payload(**overrides: Any) -> dict[str, Any]:
    return {
        "ticker": "IREN",
        "quantity": "10",
        "avg_cost": "25.5",
        "target_weight": "30",
        "tolerance": "5",
        "conviction": "high",
        **overrides,
    }


async def test_create_position_stores_normalized_ticker(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(ticker="  iren "))

    assert response.status_code == 201
    body = response.json()
    assert body["ticker"] == "IREN"
    assert body["quantity"] == "10"
    assert body["avg_cost"] == "25.5"
    assert body["conviction"] == "high"


async def test_list_positions_is_empty_without_positions(client: AsyncClient) -> None:
    response = await client.get("/positions")

    assert response.status_code == 200
    assert response.json() == []


async def test_list_positions_returns_created_positions(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="IREN"))
    await client.post("/positions", json=payload(ticker="NBIS"))

    response = await client.get("/positions")

    assert [item["ticker"] for item in response.json()] == ["IREN", "NBIS"]


async def test_duplicate_ticker_returns_conflict(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="IREN"))

    response = await client.post("/positions", json=payload(ticker="iren"))

    assert response.status_code == 409
    assert len((await client.get("/positions")).json()) == 1


@pytest.mark.parametrize(
    "overrides",
    [
        {"ticker": "  "},
        {"ticker": "IR EN"},
        {"quantity": "0"},
        {"quantity": "-1"},
        {"avg_cost": "0"},
        {"avg_cost": "1.1234567"},
        {"target_weight": "0"},
        {"target_weight": "100.01"},
        {"tolerance": "-1"},
        {"conviction": "certain"},
    ],
)
async def test_invalid_input_returns_unprocessable(
    client: AsyncClient, overrides: dict[str, str]
) -> None:
    response = await client.post("/positions", json=payload(**overrides))

    assert response.status_code == 422


async def test_decimals_are_plain_strings_without_trailing_zeros(client: AsyncClient) -> None:
    created = await client.post(
        "/positions",
        json=payload(quantity="1200.50000000", avg_cost="1E+3", target_weight="30.00"),
    )
    listed = (await client.get("/positions")).json()[0]

    assert created.status_code == 201
    for body in (created.json(), listed):
        assert body["quantity"] == "1200.5"
        assert body["avg_cost"] == "1000"
        assert body["target_weight"] == "30"
        assert body["tolerance"] == "5"
    assert listed["current_weight"] == "100"


async def test_current_weight_uses_cost_basis(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", quantity="10", avg_cost="30"))
    await client.post("/positions", json=payload(ticker="BBB", quantity="5", avg_cost="100"))
    await client.post("/positions", json=payload(ticker="CCC", quantity="2", avg_cost="100"))

    response = await client.get("/positions")

    weights = {item["ticker"]: Decimal(item["current_weight"]) for item in response.json()}
    assert weights == {"AAA": Decimal("30"), "BBB": Decimal("50"), "CCC": Decimal("20")}
    assert sum(weights.values()) == Decimal("100")


async def test_create_position_without_quantity(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(quantity="0", avg_cost="0"))

    assert response.status_code == 201
    assert response.json()["quantity"] == "0"
    assert response.json()["avg_cost"] == "0"


async def test_duplicate_ticker_without_quantity_returns_conflict(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="IREN"))

    response = await client.post(
        "/positions", json=payload(ticker="IREN", quantity="0", avg_cost="0")
    )

    assert response.status_code == 409


async def test_positions_without_quantity_do_not_change_weights(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", quantity="10", avg_cost="30"))
    await client.post("/positions", json=payload(ticker="WATCH", quantity="0", avg_cost="0"))
    await client.post("/positions", json=payload(ticker="BBB", quantity="7", avg_cost="100"))

    response = await client.get("/positions")

    weights = {item["ticker"]: item["current_weight"] for item in response.json()}
    assert weights == {"AAA": "30", "WATCH": "0", "BBB": "70"}


async def test_weights_are_zero_when_no_position_has_quantity(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", quantity="0", avg_cost="0"))
    await client.post("/positions", json=payload(ticker="BBB", quantity="0", avg_cost="0"))

    response = await client.get("/positions")

    assert response.status_code == 200
    assert [item["current_weight"] for item in response.json()] == ["0", "0"]


@pytest.mark.parametrize(
    "quantity_fields",
    [{"quantity": "0", "avg_cost": "0"}, {"quantity": "10", "avg_cost": "25.5"}],
)
@pytest.mark.parametrize("omit", [True, False])
async def test_create_position_without_target_weight(
    client: AsyncClient, quantity_fields: dict[str, str], omit: bool
) -> None:
    body = payload(**quantity_fields, target_weight=None, tolerance=None)
    if omit:
        del body["target_weight"], body["tolerance"]

    response = await client.post("/positions", json=body)

    assert response.status_code == 201
    assert response.json()["target_weight"] is None
    assert response.json()["tolerance"] is None


@pytest.mark.parametrize(
    "overrides",
    [{"target_weight": None}, {"tolerance": None}],
)
async def test_target_weight_and_tolerance_must_come_together(
    client: AsyncClient, overrides: dict[str, None]
) -> None:
    omitted = {key: value for key, value in payload().items() if key not in overrides}

    assert (await client.post("/positions", json=payload(**overrides))).status_code == 422
    assert (await client.post("/positions", json=omitted)).status_code == 422
    assert (await client.get("/positions")).json() == []


async def test_list_positions_returns_null_for_empty_target_weight(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", quantity="10", avg_cost="30"))
    await client.post(
        "/positions",
        json=payload(
            ticker="BBB", quantity="7", avg_cost="100", target_weight=None, tolerance=None
        ),
    )

    listed = {item["ticker"]: item for item in (await client.get("/positions")).json()}

    assert listed["AAA"]["target_weight"] == "30"
    assert listed["AAA"]["tolerance"] == "5"
    assert listed["BBB"]["target_weight"] is None
    assert listed["BBB"]["tolerance"] is None
    assert listed["BBB"]["current_weight"] == "70"


@pytest.mark.parametrize(
    "fields",
    [
        {"target_weight": Decimal("30"), "tolerance": None},
        {"target_weight": None, "tolerance": Decimal("5")},
    ],
)
async def test_database_rejects_target_weight_without_tolerance(
    session: AsyncSession, fields: dict[str, Decimal | None]
) -> None:
    session.add(
        Position(
            user_id=uuid4(),
            ticker="IREN",
            quantity=Decimal("0"),
            avg_cost=Decimal("0"),
            conviction="high",
            **fields,
        )
    )

    with pytest.raises(IntegrityError, match="target_weight_tolerance_together"):
        await session.flush()


async def count_theses(session: AsyncSession) -> int:
    return (await session.execute(select(func.count()).select_from(Thesis))).scalar_one()


async def test_deleting_position_deletes_its_theses(session: AsyncSession) -> None:
    before = await count_theses(session)
    position = Position(
        user_id=uuid4(),
        ticker="IREN",
        quantity=Decimal("0"),
        avg_cost=Decimal("0"),
        conviction="high",
    )
    session.add(position)
    await session.flush()
    session.add_all(
        [
            Thesis(position_id=position.id, body="first"),
            Thesis(position_id=position.id, body="second"),
        ]
    )
    await session.flush()
    assert await count_theses(session) == before + 2

    await session.execute(delete(Position).where(Position.id == position.id))

    assert await count_theses(session) == before


async def test_thesis_requires_existing_position(session: AsyncSession) -> None:
    session.add(Thesis(position_id=uuid4(), body="orphan"))

    with pytest.raises(IntegrityError, match="fk_theses_position_id_positions"):
        await session.flush()


async def thesis_bodies(session: AsyncSession, position_id: str) -> list[str]:
    rows = await session.execute(select(Thesis.body).where(Thesis.position_id == UUID(position_id)))
    return list(rows.scalars())


async def test_create_position_stores_trimmed_thesis(
    client: AsyncClient, session: AsyncSession
) -> None:
    response = await client.post("/positions", json=payload(thesis="  AI 전력 수요\n장기 성장  \n"))

    assert response.status_code == 201
    assert await thesis_bodies(session, response.json()["id"]) == ["AI 전력 수요\n장기 성장"]


@pytest.mark.parametrize("overrides", [{}, {"thesis": None}, {"thesis": ""}, {"thesis": " \n\t "}])
async def test_create_position_without_thesis_stores_no_thesis(
    client: AsyncClient, session: AsyncSession, overrides: dict[str, str | None]
) -> None:
    response = await client.post("/positions", json=payload(**overrides))

    assert response.status_code == 201
    assert await thesis_bodies(session, response.json()["id"]) == []


async def test_thesis_accepts_2000_characters_after_trimming(
    client: AsyncClient, session: AsyncSession
) -> None:
    response = await client.post("/positions", json=payload(thesis="  " + "가" * 2000 + "\n"))

    assert response.status_code == 201
    assert await thesis_bodies(session, response.json()["id"]) == ["가" * 2000]


async def test_thesis_over_2000_characters_returns_unprocessable(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(thesis="가" * 2001))

    assert response.status_code == 422
    assert (await client.get("/positions")).json() == []


async def test_duplicate_ticker_does_not_store_thesis(
    client: AsyncClient, session: AsyncSession
) -> None:
    await client.post("/positions", json=payload(thesis="first"))
    before = await count_theses(session)

    response = await client.post("/positions", json=payload(thesis="second"))

    assert response.status_code == 409
    assert await count_theses(session) == before


async def test_create_position_returns_trimmed_thesis(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(thesis="  AI 전력 수요  "))

    assert response.json()["thesis"] == "AI 전력 수요"


@pytest.mark.parametrize("overrides", [{}, {"thesis": None}, {"thesis": " \n "}])
async def test_create_position_without_thesis_returns_null(
    client: AsyncClient, overrides: dict[str, str | None]
) -> None:
    response = await client.post("/positions", json=payload(**overrides))

    assert response.status_code == 201
    assert response.json()["thesis"] is None


async def test_list_positions_returns_thesis(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", thesis="AI 전력 수요"))
    await client.post("/positions", json=payload(ticker="BBB"))

    listed = {item["ticker"]: item["thesis"] for item in (await client.get("/positions")).json()}

    assert listed == {"AAA": "AI 전력 수요", "BBB": None}


async def test_list_positions_returns_latest_thesis(
    client: AsyncClient, session: AsyncSession
) -> None:
    created = await client.post("/positions", json=payload(ticker="AAA"))
    await client.post("/positions", json=payload(ticker="BBB", thesis="other"))
    position_id = UUID(created.json()["id"])
    session.add_all(
        [
            Thesis(
                position_id=position_id, body="newest", created_at=datetime(2026, 3, 1, tzinfo=UTC)
            ),
            Thesis(
                position_id=position_id, body="oldest", created_at=datetime(2026, 1, 1, tzinfo=UTC)
            ),
            Thesis(
                position_id=position_id, body="middle", created_at=datetime(2026, 2, 1, tzinfo=UTC)
            ),
        ]
    )
    await session.flush()

    listed = (await client.get("/positions")).json()

    assert [(item["ticker"], item["thesis"]) for item in listed] == [
        ("AAA", "newest"),
        ("BBB", "other"),
    ]


async def stored_name(session: AsyncSession, position_id: str) -> str | None:
    rows = await session.execute(select(Position.name).where(Position.id == UUID(position_id)))
    return rows.scalar_one()


async def test_create_position_stores_trimmed_name(
    client: AsyncClient, session: AsyncSession
) -> None:
    response = await client.post("/positions", json=payload(name="  IREN LTD \n"))

    assert response.status_code == 201
    assert response.json()["name"] == "IREN LTD"
    assert await stored_name(session, response.json()["id"]) == "IREN LTD"


@pytest.mark.parametrize("overrides", [{}, {"name": None}, {"name": ""}, {"name": " \n\t "}])
async def test_create_position_without_name_stores_null(
    client: AsyncClient, session: AsyncSession, overrides: dict[str, str | None]
) -> None:
    response = await client.post("/positions", json=payload(**overrides))

    assert response.status_code == 201
    assert "name" in response.json()
    assert response.json()["name"] is None
    assert await stored_name(session, response.json()["id"]) is None


async def test_name_accepts_200_characters_after_trimming(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(name="  " + "가" * 200 + "\n"))

    assert response.status_code == 201
    assert response.json()["name"] == "가" * 200


async def test_name_over_200_characters_returns_unprocessable(client: AsyncClient) -> None:
    response = await client.post("/positions", json=payload(name="A" * 201))

    assert response.status_code == 422
    assert (await client.get("/positions")).json() == []


async def test_list_positions_returns_name(client: AsyncClient) -> None:
    await client.post("/positions", json=payload(ticker="AAA", name="AAA CORP"))
    await client.post("/positions", json=payload(ticker="BBB"))

    listed = (await client.get("/positions")).json()

    assert [(item["ticker"], item["name"]) for item in listed] == [
        ("AAA", "AAA CORP"),
        ("BBB", None),
    ]


async def create(client: AsyncClient, **overrides: Any) -> str:
    response = await client.post("/positions", json=payload(**overrides))
    assert response.status_code == 201
    return str(response.json()["id"])


async def other_users_position(session: AsyncSession) -> UUID:
    position = Position(
        user_id=uuid4(),
        ticker="OTHER",
        quantity=Decimal("100"),
        avg_cost=Decimal("100"),
        conviction="high",
    )
    session.add(position)
    await session.flush()
    session.add(Thesis(position_id=position.id, body="theirs"))
    await session.flush()
    return position.id


async def test_get_position_matches_list_item(client: AsyncClient, session: AsyncSession) -> None:
    await other_users_position(session)
    await create(client, ticker="AAA", quantity="10", avg_cost="30")
    position_id = await create(
        client, ticker="BBB", name="BBB CORP", quantity="7", avg_cost="100", thesis="AI 전력 수요"
    )
    listed = {item["id"]: item for item in (await client.get("/positions")).json()}

    response = await client.get(f"/positions/{position_id}")

    assert response.status_code == 200
    assert response.json() == listed[position_id]
    assert response.json()["current_weight"] == "70"
    assert response.json()["name"] == "BBB CORP"
    assert response.json()["thesis"] == "AI 전력 수요"


async def test_get_position_without_thesis_or_quantity(client: AsyncClient) -> None:
    position_id = await create(client, quantity="0", avg_cost="0")

    response = await client.get(f"/positions/{position_id}")

    assert response.status_code == 200
    assert response.json()["thesis"] is None
    assert response.json()["current_weight"] == "0"


async def test_missing_position_returns_not_found(client: AsyncClient) -> None:
    missing = uuid4()

    assert (await client.get(f"/positions/{missing}")).status_code == 404
    assert (
        await client.put(f"/positions/{missing}/thesis", json={"thesis": "new"})
    ).status_code == 404
    assert (await client.delete(f"/positions/{missing}")).status_code == 404


async def test_other_users_position_returns_not_found(
    client: AsyncClient, session: AsyncSession
) -> None:
    theirs = await other_users_position(session)

    assert (await client.get(f"/positions/{theirs}")).status_code == 404
    assert (
        await client.put(f"/positions/{theirs}/thesis", json={"thesis": "mine"})
    ).status_code == 404
    assert (await client.delete(f"/positions/{theirs}")).status_code == 404
    assert await thesis_bodies(session, str(theirs)) == ["theirs"]
    assert await session.get(Position, theirs) is not None


async def test_replace_thesis_adds_row_and_returns_latest(
    client: AsyncClient, session: AsyncSession
) -> None:
    position_id = await create(client, thesis="first")

    second = await client.put(f"/positions/{position_id}/thesis", json={"thesis": "  second \n"})
    third = await client.put(f"/positions/{position_id}/thesis", json={"thesis": "third"})

    assert second.status_code == 200
    assert second.json()["thesis"] == "second"
    assert third.json()["thesis"] == "third"
    assert sorted(await thesis_bodies(session, position_id)) == ["first", "second", "third"]
    fetched = await client.get(f"/positions/{position_id}")
    assert third.json() == fetched.json()
    assert (await client.get("/positions")).json() == [fetched.json()]


async def test_replace_thesis_on_position_without_thesis(
    client: AsyncClient, session: AsyncSession
) -> None:
    position_id = await create(client)

    response = await client.put(f"/positions/{position_id}/thesis", json={"thesis": "first"})

    assert response.status_code == 200
    assert response.json()["thesis"] == "first"
    assert await thesis_bodies(session, position_id) == ["first"]


@pytest.mark.parametrize("thesis", ["same", "  same \n"])
async def test_replace_thesis_with_same_text_adds_no_row(
    client: AsyncClient, session: AsyncSession, thesis: str
) -> None:
    position_id = await create(client, thesis="same")

    response = await client.put(f"/positions/{position_id}/thesis", json={"thesis": thesis})

    assert response.status_code == 200
    assert response.json()["thesis"] == "same"
    assert await thesis_bodies(session, position_id) == ["same"]


async def test_replace_thesis_back_to_older_text_adds_row(
    client: AsyncClient, session: AsyncSession
) -> None:
    position_id = await create(client, thesis="first")
    await client.put(f"/positions/{position_id}/thesis", json={"thesis": "second"})

    response = await client.put(f"/positions/{position_id}/thesis", json={"thesis": "first"})

    assert response.json()["thesis"] == "first"
    assert sorted(await thesis_bodies(session, position_id)) == ["first", "first", "second"]


@pytest.mark.parametrize("body", [{"thesis": ""}, {"thesis": " \n\t "}, {"thesis": None}, {}])
async def test_replace_thesis_rejects_empty_text(
    client: AsyncClient, session: AsyncSession, body: dict[str, str | None]
) -> None:
    position_id = await create(client, thesis="first")

    response = await client.put(f"/positions/{position_id}/thesis", json=body)

    assert response.status_code == 422
    assert await thesis_bodies(session, position_id) == ["first"]


async def test_replace_thesis_length_limit(client: AsyncClient, session: AsyncSession) -> None:
    position_id = await create(client)

    accepted = await client.put(
        f"/positions/{position_id}/thesis", json={"thesis": "  " + "가" * 2000 + "\n"}
    )
    rejected = await client.put(f"/positions/{position_id}/thesis", json={"thesis": "가" * 2001})

    assert accepted.status_code == 200
    assert rejected.status_code == 422
    assert await thesis_bodies(session, position_id) == ["가" * 2000]


async def test_delete_position_removes_it_and_its_theses(
    client: AsyncClient, session: AsyncSession
) -> None:
    kept = await create(client, ticker="AAA", thesis="kept")
    position_id = await create(client, ticker="BBB", thesis="first")
    await client.put(f"/positions/{position_id}/thesis", json={"thesis": "second"})

    response = await client.delete(f"/positions/{position_id}")

    assert response.status_code == 204
    assert response.content == b""
    assert [item["id"] for item in (await client.get("/positions")).json()] == [kept]
    assert await thesis_bodies(session, position_id) == []
    assert await thesis_bodies(session, kept) == ["kept"]
    assert (await client.get(f"/positions/{position_id}")).status_code == 404
    assert (await client.delete(f"/positions/{position_id}")).status_code == 404


async def test_deleted_ticker_can_be_added_again(client: AsyncClient) -> None:
    position_id = await create(client, ticker="IREN")
    await client.delete(f"/positions/{position_id}")

    response = await client.post("/positions", json=payload(ticker="IREN"))

    assert response.status_code == 201
