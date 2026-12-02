# Teje

장기투자자용 모바일 앱. 종목별 투자 테제와 포트폴리오 비중을 묶어, 테제가 흔들리면 비중을 다시 보게 만든다.
전체 기획서: @docs/spec.md (작업 전 관련 섹션을 먼저 읽을 것)

## 어기면 안 되는 원칙

- 테제는 사용자가 쓴다. 앱·AI는 기록, 알림, 대조만 한다.
- 매수·매도 추천, 목표가, 비중 추천을 절대 출력하지 않는다 (규제 리스크: 유사투자자문업).
- AI의 테제·가정·상태·이벤트 변경은 모두 "제안"이고 사용자 승인 후 반영.
- AI 출력 문장마다 근거(원문 인용) 필수. 근거 없는 문장은 서버가 제거, 숫자는 원문에 있는 것만.
- 실시간 시세 화면, 일일 수익률 강조, 시세 차트 금지 (장기 관점).
- 현재 비중은 저장하지 않고 보유 수량 × 시세로 매번 계산.
- "점검 필요"는 테이블이 아니라 조회 조건.
- 게이트 통과 전에는 다음 단계 기능을 만들지 않는다 (1인 개발, 범위 통제).

## 스택 요약

- 앱: Expo SDK 58 / RN 0.88 / TS / Expo Router, TanStack Query, Zustand, RHF+Zod, openapi-typescript
- 서버: FastAPI + SQLAlchemy 2.0 + Alembic. 같은 코드로 API 서버와 SQS 워커 두 프로세스
- DB: PostgreSQL (pgvector, pg_bigm). 핵심 테이블 6개: 포지션, 테제(1:1), 가정(테제 1:N), 이벤트, 스크랩, 매매 기록
- AI: LangGraph, Claude Haiku 5.5(대량 추출·판정) / Sonnet 5.5(판단·작성) / Opus 5.5(프리모템·분기 회고), Voyage 임베딩, Langfuse
- 시작 인프라: EC2 한 대 + Docker Compose (API, 워커, Postgres, Redis) + SQS/EventBridge/S3. 최종은 ECS/RDS, Terraform
- 모노레포: Turborepo
- 시세: 1단계는 사용자가 현재가 직접 입력

## 미결정

docs/spec.md 맨 끝 "결정이 필요한 사항" 참고. 미결정 항목에 기대는 코드는 짜기 전에 물어볼 것.
