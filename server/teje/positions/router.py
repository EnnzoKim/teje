from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import ScalarSelect, delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import InstrumentedAttribute, aliased

from teje.core.auth import CurrentUserId
from teje.core.db import SessionDep
from teje.positions.models import Position, Thesis
from teje.positions.schemas import (
    PositionCreate,
    PositionFields,
    PositionRead,
    PositionWithWeight,
    ThesisUpdate,
)

router = APIRouter(prefix="/positions", tags=["positions"])

UNIQUE_TICKER_CONSTRAINT = "uq_positions_user_id_ticker"


def not_found() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Position not found")


def latest_thesis_body(position_id: InstrumentedAttribute[UUID] | UUID) -> ScalarSelect[str]:
    return (
        select(Thesis.body)
        .where(Thesis.position_id == position_id)
        .order_by(Thesis.created_at.desc(), Thesis.id.desc())
        .limit(1)
        .scalar_subquery()
    )


async def load_positions(
    session: AsyncSession, user_id: UUID, position_id: UUID | None = None
) -> list[PositionWithWeight]:
    cost = Position.quantity * Position.avg_cost
    total_cost = func.nullif(func.sum(cost).over(), 0)
    current_weight = func.coalesce(func.round(cost / total_cost * 100, 2), 0)
    weighted = (
        select(
            Position,
            current_weight.label("current_weight"),
            latest_thesis_body(Position.id).label("thesis"),
        )
        .where(Position.user_id == user_id)
        .subquery()
    )
    position = aliased(Position, weighted)
    query = select(position, weighted.c.current_weight, weighted.c.thesis).order_by(
        position.created_at, position.id
    )
    if position_id is not None:
        query = query.where(position.id == position_id)
    rows = await session.execute(query)
    return [
        PositionWithWeight(
            **PositionFields.model_validate(row).model_dump(),
            thesis=thesis,
            current_weight=weight,
        )
        for row, weight, thesis in rows
    ]


async def load_position(
    session: AsyncSession, user_id: UUID, position_id: UUID
) -> PositionWithWeight:
    positions = await load_positions(session, user_id, position_id)
    if not positions:
        raise not_found()
    return positions[0]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_position(
    payload: PositionCreate, session: SessionDep, user_id: CurrentUserId
) -> PositionRead:
    position = Position(user_id=user_id, **payload.model_dump(exclude={"thesis"}))
    session.add(position)
    try:
        await session.flush()
        if payload.thesis is not None:
            session.add(Thesis(position_id=position.id, body=payload.thesis))
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        if UNIQUE_TICKER_CONSTRAINT not in str(error.orig):
            raise
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Position for {payload.ticker} already exists"
        ) from error
    await session.refresh(position)
    return PositionRead(
        **PositionFields.model_validate(position).model_dump(), thesis=payload.thesis
    )


@router.get("")
async def list_positions(session: SessionDep, user_id: CurrentUserId) -> list[PositionWithWeight]:
    return await load_positions(session, user_id)


@router.get("/{position_id}")
async def get_position(
    position_id: UUID, session: SessionDep, user_id: CurrentUserId
) -> PositionWithWeight:
    return await load_position(session, user_id, position_id)


@router.put("/{position_id}/thesis")
async def replace_thesis(
    position_id: UUID, payload: ThesisUpdate, session: SessionDep, user_id: CurrentUserId
) -> PositionWithWeight:
    owned = await session.execute(
        select(Position.id)
        .where(Position.id == position_id, Position.user_id == user_id)
        .with_for_update()
    )
    if owned.scalar_one_or_none() is None:
        raise not_found()
    current = (await session.execute(select(latest_thesis_body(position_id)))).scalar_one()
    if payload.thesis != current:
        session.add(
            Thesis(position_id=position_id, body=payload.thesis, created_at=func.clock_timestamp())
        )
    await session.commit()
    return await load_position(session, user_id, position_id)


@router.delete("/{position_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_position(position_id: UUID, session: SessionDep, user_id: CurrentUserId) -> None:
    deleted = await session.execute(
        delete(Position)
        .where(Position.id == position_id, Position.user_id == user_id)
        .returning(Position.id)
    )
    if deleted.scalar_one_or_none() is None:
        raise not_found()
    await session.commit()
