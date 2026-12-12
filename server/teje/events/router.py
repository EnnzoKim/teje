from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from fastapi.exceptions import RequestValidationError
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from teje.core.auth import CurrentUserId
from teje.core.db import SessionDep
from teje.events.models import Event
from teje.events.schemas import EventCreate, EventPrecision, EventRead, EventUpdate, period_start
from teje.positions.models import Position
from teje.positions.router import not_found as position_not_found

router = APIRouter(tags=["events"])


def event_not_found() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")


async def require_position(session: AsyncSession, user_id: UUID, position_id: UUID) -> None:
    owned = await session.execute(
        select(Position.id).where(Position.id == position_id, Position.user_id == user_id)
    )
    if owned.scalar_one_or_none() is None:
        raise position_not_found()


@router.get("/positions/{position_id}/events")
async def list_events(
    position_id: UUID, session: SessionDep, user_id: CurrentUserId
) -> list[EventRead]:
    await require_position(session, user_id, position_id)
    events = await session.execute(
        select(Event)
        .where(Event.position_id == position_id)
        .order_by(Event.date.asc().nulls_last(), Event.created_at, Event.id)
    )
    return [EventRead.model_validate(event) for event in events.scalars()]


@router.post("/positions/{position_id}/events", status_code=status.HTTP_201_CREATED)
async def create_event(
    position_id: UUID, payload: EventCreate, session: SessionDep, user_id: CurrentUserId
) -> EventRead:
    await require_position(session, user_id, position_id)
    event = Event(
        position_id=position_id, **payload.model_dump(), created_at=func.clock_timestamp()
    )
    session.add(event)
    await session.commit()
    await session.refresh(event)
    return EventRead.model_validate(event)


@router.patch("/events/{event_id}")
async def update_event(
    event_id: UUID, payload: EventUpdate, session: SessionDep, user_id: CurrentUserId
) -> EventRead:
    found = await session.execute(
        select(Event)
        .join(Position, Position.id == Event.position_id)
        .where(Event.id == event_id, Position.user_id == user_id)
        .with_for_update(of=Event)
    )
    event = found.scalar_one_or_none()
    if event is None:
        raise event_not_found()
    changes = payload.model_dump(exclude_unset=True)
    precision = EventPrecision(changes.get("precision", event.precision))
    date = changes.get("date", event.date)
    if "date" not in changes and precision is EventPrecision.UNKNOWN:
        date = None
    try:
        changes["date"] = period_start(date, precision)
    except ValueError as error:
        raise RequestValidationError(
            [{"type": "value_error", "loc": ("body", "date"), "msg": str(error)}]
        ) from error
    for field, value in changes.items():
        setattr(event, field, value)
    await session.commit()
    await session.refresh(event)
    return EventRead.model_validate(event)


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event_id: UUID, session: SessionDep, user_id: CurrentUserId) -> None:
    owned_positions = select(Position.id).where(Position.user_id == user_id)
    deleted = await session.execute(
        delete(Event)
        .where(Event.id == event_id, Event.position_id.in_(owned_positions))
        .returning(Event.id)
    )
    if deleted.scalar_one_or_none() is None:
        raise event_not_found()
    await session.commit()
