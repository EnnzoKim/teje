# Teje

장기투자자용 모바일 앱. 종목별 투자 테제와 포트폴리오 비중을 묶어, 테제가 흔들리면 비중을 다시 보게 만든다.
전체 기획서: 노션 "Teje 앱 기획서"(https://app.notion.com/p/42a8857bee5a80c0a5defb777c254277) (작업 전 관련 섹션을 먼저 읽을 것)

## 작업 규칙

작업을 시작하기 전에 노션 "Claude 작업 프로세스"(https://app.notion.com/p/42c8857bee5a8162b184dd77eab443d9)를 읽고 따른다.
규칙의 원본은 노션이다. 이 파일이나 메모리에 규칙 내용을 복사하지 않는다.

## 어기면 안 되는 원칙

- 테제는 사용자가 쓴다. 앱·AI는 기록, 알림, 대조만 한다.
- 매수·매도 추천, 목표가, 비중 추천을 절대 출력하지 않는다 (규제 리스크: 유사투자자문업).
- AI의 테제·가정·상태·이벤트 변경은 모두 "제안"이고 사용자 승인 후 반영.
- AI 출력 문장마다 근거(원문 인용) 필수. 근거 없는 문장은 서버가 제거, 숫자는 원문에 있는 것만.
- 실시간 시세 화면, 일일 수익률 강조, 시세 차트 금지 (장기 관점).
- 현재 비중은 저장하지 않고 보유 수량 × 평균 단가(매수 금액 기준)로 매번 계산. 시세는 쓰지 않는다.
- "점검 필요"는 테이블이 아니라 조회 조건.
- 게이트 통과 전에는 다음 단계 기능을 만들지 않는다 (1인 개발, 범위 통제).

## 스택 요약

- 앱: Expo SDK 58 / RN 0.88 / TS / Expo Router, TanStack Query, Zustand, RHF+Zod, openapi-typescript
- 서버: FastAPI + SQLAlchemy 2.0 + Alembic. 같은 코드로 API 서버와 SQS 워커 두 프로세스
- DB: PostgreSQL (pgvector, pg_bigm). 핵심 테이블: 포지션, 테제(포지션 1:N, 고칠 때마다 줄을 쌓고 가장 최근 줄이 지금 테제), 이벤트, 스크랩, 매매 기록. 가정은 보류(2026-12-11)
- AI: LangGraph, Claude Haiku 5.5(대량 추출·판정) / Sonnet 5.5(판단·작성) / Opus 5.5(프리모템·분기 회고), Voyage 임베딩, Langfuse
- 시작 인프라: EC2 한 대 + Docker Compose (API, 워커, Postgres, Redis) + SQS/EventBridge/S3. 최종은 ECS/RDS, Terraform
- 저장소: 앱·서버·인프라를 한 저장소에 (`mobile/`, `server/`, `infra/`). 1인 개발이고 API 타입을 함께 바꾸기 때문. Turborepo는 JS 패키지가 둘 이상 생길 때 도입
- AI 코드는 `server/teje/ai/`, 평가 세트는 `server/evals/`. 무거운 AI 의존성은 pyproject의 `ai` 그룹으로 분리해 워커 이미지에만 설치
- 시세: 쓰지 않는다. 현재가를 저장하지도 가져오지도 않고, 비중은 매수 금액 기준

## 미결정

노션 기획서(https://app.notion.com/p/42a8857bee5a80c0a5defb777c254277) 맨 끝 "결정이 필요한 사항" 참고. 미결정 항목에 기대는 코드는 짜기 전에 물어볼 것.
