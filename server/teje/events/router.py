from uuid import UUID

from fastapi import APIRouter, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from teje.core.auth import CurrentUserId
from teje.core.db import SessionDep
from teje.events.models import Event
from teje.events.schemas import EventCreate, EventRead
from teje.positions.models import Position
from teje.positions.router import not_found as position_not_found

router = APIRouter(tags=["events"])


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
