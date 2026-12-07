# Teje server

FastAPI API 서버. 파이썬 3.13, 패키지 관리는 uv.

## 준비

저장소 루트에서 `.env.example`을 `.env`로 복사하고 값을 채운다.

```
POSTGRES_USER=<user>
POSTGRES_PASSWORD=<password>
POSTGRES_DB=<db>
DATABASE_URL=postgresql+asyncpg://<user>:<password>@localhost:5432/<db>
```

## DB 띄우기

저장소 루트에서 실행한다.

```
docker compose up -d
docker compose down
```

데이터는 `db-data` 볼륨에 남는다. 지우려면 `docker compose down -v`.

## 서버 실행

아래 명령은 모두 `server/`에서 실행한다.

```
uv sync
uv run uvicorn teje.main:app --reload
curl localhost:8000/health
```

## 마이그레이션

```
uv run alembic upgrade head
uv run alembic revision --autogenerate -m "<설명>"
```

## 검사

```
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

`pytest`는 DB가 떠 있어야 통과한다.
