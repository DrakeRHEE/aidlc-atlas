# 참고 자료 — 외부 코드 리뷰 결과 (2026-11-11)

> 작성: 2026-11-12. 다음 인텐트(Bedrock 브리핑 + 화면 스타일링)의 **입력 자료**다.
> 커밋 6efaec8 기준 저장소 사본에서 lint·typecheck·test·audit·build·check:bundle을 직접 돌리고,
> 서버·웹 코드를 읽어 확인했다. 아래 위치(파일:줄)는 그 커밋 기준이다.
>
> **이 문서를 읽는 단계에 주는 지시**: 1장 "실측 결과"와 2장의 위치는 재조사하지 말고 받는다.
> 2장은 이번 인텐트 범위, 3장은 **이번 범위 밖**(별도 refactor 인텐트) — 3장 항목은 손대지 말고 deferred-backlog로 남긴다.

---

## 1. 실측 결과

- lint, typecheck, build, check:bundle 통과. 단위·통합 2,201개 통과(2개 건너뜀), 줄 커버리지 97%, 브랜치 86%.
- `npm audit`: high 이상 0건, moderate 9건(glob 포함).
- 진입 JS gzip 448KB(진입 전체 약 708KB, 한도 709,610B). 라우트는 모두 즉시 import(`app-shell/registry.ts:184` `eager: true`).
- 보안 경계는 양호: 127.0.0.1 고정, Host 허용 목록(DNS rebinding 방어), 변경 요청 Origin 검사, 엄격한 CSP,
  shell 실행 없음, `openInside`/`readInside`의 realpath 기준 루트 밖 거부, 토큰은 환경변수 이름만 저장.

## 2. 이번 인텐트 범위 (브리핑의 신뢰성과 직접 관련)

| 번호 | 문제 | 위치 | 고칠 방향 |
|---|---|---|---|
| CR-1 | 한 출처가 실패(시간 초과 등)하면 그 프로젝트가 스냅샷에서 빠진다. 모든 출처가 실패할 때만 이전 스냅샷을 유지 | `src/server/snapshot/load.ts:59-66`, `src/server/reread/manager.ts:297-305` | 실패한 출처는 마지막 정상 워크스페이스를 유지하고 "오래됨" 표시. 브리핑 사실 묶음에도 오래됨 표시 |
| CR-2 | 출처마다 10초 고정 제한, 동시 읽기 2개. 커서는 `ok`로 끝난 출처만 보관 → 처음 읽기가 느린 큰 출처는 매번 처음부터 다시 읽어 계속 실패할 수 있음 | `src/server/record-reader/limit.ts:8-9`, `src/server/record-reader/index.ts:347,366` | 실패한 출처도 부분·이전 커서 유지, 또는 진행 중이면 연장되는 제한 |
| CR-3 | 감사 파일 증분 읽기가 매번 앞부분 전체를 다시 읽어 SHA-256 계산(O(파일 크기)), 남은 부분도 한 번에 할당 | `src/server/record-reader/cursor.ts:137-141` | 파일별 바이트 상한, 앞부분 검증은 크기 + 끝 N KB 해시(+inode) |
| CR-4 | state·intents·스페이스 문서를 크기 검사 없이 통째로 읽음(원격 저장소는 신뢰할 수 없는 입력) | `src/server/record-reader/state.ts:137`, `intents.ts:87`, `extras.ts:103` | `trace.ts`·`plugins.ts`처럼 stat 후 상한 |
| CR-5 | `unhandledRejection` 로그가 `String(reason)` — 기록 값이 로그에 들어갈 수 있음(NFR2.17과 어긋남) | `src/server/main.ts:262` | 이름·코드만 기록 |
| CR-6 | 웹 데이터 로딩 effect가 약 27곳에서 수작업 반복. "TWIN FILE — must stay identical" 쌍 둘. U4·U6 `use-load` 거의 동일 | `u5-cost/charts/use-chart-request.ts:5` ↔ `u8-reports-analytics/chart-request.ts:5`, `u5-cost/LazyCostCharts.tsx:6` ↔ `u8-reports-analytics/ReportChartsSlot.tsx:6`, `u4-decisions-time/slots/use-load.ts`, `u6-governance/slots/use-load.ts` | 공통 `useResource(key, load)`(dataVersion 키) 하나로. 새 브리핑 화면도 이것을 쓴다. 동작·응답 모양 불변 |
| CR-7 | 서버의 "스냅샷 일관성 재시도" 루프(MAX_ATTEMPTS = 5 + snapshotId 비교)가 약 9벌 | 예: `src/server/u5-cost/index.ts:144-154`, `src/server/u4-decisions-time/index.ts:290` | `withStableSnapshot()` 하나로. 새 특이점·브리핑 서버 코드도 이것을 쓴다 |

## 3. 이번 범위 밖 (별도 refactor 인텐트 — deferred-backlog로)

- 폴더가 기능이 아니라 전달 단위(u1~u10) 기준. 테스트 폴더는 u1~u28이라 한 부품의 시험이 여러 폴더에 흩어짐(DecisionGraph 6곳).
  "U10"이 VisualKit과 `u10-value-insights` 두 뜻. 하위 단위가 상위 단위를 import(`u2-ingestion/SettingsPage.tsx:39` → `u10-value-insights/boundary.tsx`, eslint 예외 `eslint.config.js:392-395`).
  `useRequest`가 `u3-hierarchy-people/use-request.ts`에 있고 u4·u5·u6이 씀.
- `eslint.config.js` 1,166줄(files 블록 33개, 제한 규칙 46개, flat config라 블록마다 목록 반복), `vitest.config.ts`의 단위별 커버리지 소유·변경 이력 머리말.
  → 의존 규칙 도구(dependency-cruiser 또는 eslint-plugin-boundaries)로 옮길지는 팀 관행(team.md Code Style) 변경이므로 Practices Discovery에서.
- 진입 묶음 바이트 단위 예산(여유 약 800B, Node 버전별 gzip 차이로 CI 실패 이력 92eb913)과 라우트 지연 로딩.
- `u6-governance/index.ts` 1,242줄 분리, 큰 웹 부품(DecisionGraph 673줄, PeoplePage 569줄) 분리.
- 시험의 소스 글자 검사(27개 파일), `textContent` 완전 일치, testid 위주 선택자.
- 데이터 폴더 `ATLAS_DATA_DIR`가 이미 있는 다른 폴더(예: 홈)면 조용히 700으로 좁힘(`app-settings/data-dir.ts:94-95`).
- 클론 쓰기 fs가 경로를 클론 폴더 안으로 직접 제한하지 않음(isomorphic-git 검사에 의존, `source-registry/git/sync.ts:113-165`).
