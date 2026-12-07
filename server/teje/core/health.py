from typing import Literal

from fastapi import APIRouter, Response, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from teje.core.db import SessionDep

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok", "unavailable"]
    database: bool


@router.get("/health")
async def health(session: SessionDep, response: Response) -> HealthResponse:
    try:
        await session.execute(text("SELECT 1"))
    except (SQLAlchemyError, OSError):
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthResponse(status="unavailable", database=False)
    return HealthResponse(status="ok", database=True)
