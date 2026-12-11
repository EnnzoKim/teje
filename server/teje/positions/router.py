from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from teje.core.auth import CurrentUserId
from teje.core.db import SessionDep
from teje.positions.models import Position, Thesis
from teje.positions.schemas import (
    PositionCreate,
    PositionFields,
    PositionRead,
    PositionWithWeight,
)

router = APIRouter(prefix="/positions", tags=["positions"])

UNIQUE_TICKER_CONSTRAINT = "uq_positions_user_id_ticker"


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
    cost = Position.quantity * Position.avg_cost
    total_cost = func.nullif(func.sum(cost).over(), 0)
    current_weight = func.coalesce(func.round(cost / total_cost * 100, 2), 0)
    latest_thesis = (
        select(Thesis.body)
        .where(Thesis.position_id == Position.id)
        .order_by(Thesis.created_at.desc(), Thesis.id.desc())
        .limit(1)
        .scalar_subquery()
    )
    rows = await session.execute(
        select(Position, current_weight, latest_thesis)
        .where(Position.user_id == user_id)
        .order_by(Position.created_at, Position.id)
    )
    return [
        PositionWithWeight(
            **PositionFields.model_validate(position).model_dump(),
            thesis=thesis,
            current_weight=weight,
        )
        for position, weight, thesis in rows
    ]
