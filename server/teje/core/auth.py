from typing import Annotated
from uuid import UUID

from fastapi import Depends

DEV_USER_ID = UUID("00000000-0000-7000-8000-000000000001")


async def get_current_user_id() -> UUID:
    return DEV_USER_ID


CurrentUserId = Annotated[UUID, Depends(get_current_user_id)]
