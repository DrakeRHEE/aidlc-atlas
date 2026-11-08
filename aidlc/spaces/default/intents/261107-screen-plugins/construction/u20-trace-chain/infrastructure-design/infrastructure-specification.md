# 인프라 명세 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(TraceIndex·TraceScreens — 같은 Node 프로세스·웹 묶음), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U20은 기존 추적 서버 코드에 파생 값 하나와 화면 변화를 더한다 — 새 라우트·새 파일 읽기·쓰기 없음.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`, 바인딩 `127.0.0.1:4780`(불변) |
| 서버 경로 | 기존 C15·C17 응답의 선택 필드 `traceState` 추가뿐(항상 채움) |
| 읽는 곳·쓰는 곳 | 불변(판정 입력은 이미 읽는 추적 파일 목록) |
| 웹 묶음 | 진입 한도 709,610B 그대로(여유 5,012B, 목표 순증가 +1,000B 이하). `/trace` 화면은 기존 지연 묶음 유지 |
| 저장소에 더하는 파일(새) | `src/server/u9-traceability/trace-state.ts`와 시험 폴더 — 샘플 데이터 추가 없음 |
| 고치는 파일(요지) | `index.ts`·`routes.ts`·`shared/contracts/trace.ts`·웹 `u9-traceability/{TraceListPage,TraceTab,TraceSummaryLine}.tsx`·`messages.ts`·`vitest.config.ts` — 전체는 `nfr-design/logical-components.md` |
| `chain/**` | 무변경(단위 시작 HEAD 기준 diff 비어 있음 확인) |
| CSP·Host/Origin·비밀 값·새 의존 | 불변·없음 |

## 되돌리기

- 직전 `main` 커밋 체크아웃 + 같은 실행 명령(team.md). 데이터 이행 없음. traceState는 파생 값이라 옛 버전으로 돌아가면 그냥 사라진다(양방향 안전).

## Assumptions & Open Questions

- 없음.
