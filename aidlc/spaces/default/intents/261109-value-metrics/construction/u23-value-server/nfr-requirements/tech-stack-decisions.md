# 기술 선택 — u23-value-server

> 입력: codekb `technology-stack.md`·`architecture.md`, `construction/u23-value-server/functional-design/functional-spec.md`, `inception/requirements-analysis/requirements.md`(NFR10·NFR11), `inception/contract-design/contract-summary.md`(C40·C41·C44), `inception/domain-design/decisions.md`(ADR-001·003).

**새 기술 선택 없음** — 기존 스택·기존 패턴을 그대로 쓴다.

| 영역 | 선택 | 근거 |
|---|---|---|
| 언어·런타임 | TypeScript, Node (기존) | 기존 서버 단위와 같은 체계 |
| HTTP | Fastify 라우트 플러그인(기존 `/api/v1` 경계) | 새 경로 둘을 기존 경계 안에 등록 — 보안 검사·오류 모양을 공짜로 받는다(NFR2.231) |
| 계산 구조 | 순수 함수 + `snapshotId` 키 캐시 슬롯 (기존 U8 `value-metrics` 패턴) | ADR-001이 이 패턴 복제를 결정 — 캐시 키만 3성분으로 확장(BR217.1) |
| 저장 | 기존 `app-settings` 구역 파일 (새 구역 `baseline`·`baseline-demo`) | ADR-003. 원자 쓰기·직렬화·비밀 값 차단을 기존 코드가 제공(NFR6.234·NFR2.234) |
| 계약 | `src/shared/contracts/`에 새 파일 하나 추가 | 기존 계약 파일 불변(NFR7.231), C40·C41 모양 그대로 |
| 시험 | Vitest (단위·통합), perf·memory 프로젝트의 새 케이스 | 기존 체계 — 새 러너·새 의존 없음 |

`package.json`·`package-lock.json` 불변이 이 단위의 검증 항목이다(NFR10). 실행 의존·차트 라이브러리·폰트를 더하지 않는다.

## 기각한 대안

- **새 캐시 라이브러리**: 기존 슬롯 패턴으로 충분하고 NFR10이 새 의존을 금지한다.
- **별도 지표 저장(영속 집계)**: 파생 지표는 스냅샷에서 매번 재조합하는 값이라 영속이 불필요하고, 조회 전용 원칙(NFR5)과도 어긋난다.
- **U8 안에 넣기**: 보증 ④(추적)를 읽을 수 없어 기각 — 도메인 설계 ADR-001의 기각 사유 그대로.

## Assumptions & Open Questions

- 없음.
