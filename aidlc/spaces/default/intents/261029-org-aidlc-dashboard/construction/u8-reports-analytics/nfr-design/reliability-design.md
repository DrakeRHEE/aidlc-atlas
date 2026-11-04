# 신뢰성 설계 — U8 보고와 분석

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.63~NFR6.68, NFR7.18~NFR7.19, NFR8.8, NFR9.15, NFR10.10, NFR11.10), `functional-design/rules.md`.

| 요구 | 설계 |
|---|---|
| NFR6.63 같은 스냅샷 | U8 입구는 `SnapshotStore`를 받는다(logical-components.md). `index.ts` `attempt()`: (1) 시작 때 `store.get().snapshotId`를 읽음, (2) 필요한 것만 기다림 — U4 `decisions.view()`(IndexSlot), U5 `cost.summary({ level: 'org', from, to })`(요약만, `costSummary()`가 아님 — 그것은 snapshot을 버림), U6 `governance.view()`(조직 비교만), U3 `directory.listProjects()`, (3) 비교: U4는 `slot.snapshotId`, U5는 `answer.view.snapshot.snapshotId`, U6는 `view.snapshot.snapshotId`, U3는 결과에 snapshotId가 없으므로 모든 await 뒤 `store.get().snapshotId`가 처음 값과 같은지(U5 `view()`와 같은 방식), (4) 이 비교 뒤 await 없음. 다르면 다시, 5번 넘으면 409 `READ_IN_PROGRESS`(U5~U7과 같은 모양). 프로젝트 → 조직 맵은 U3 `listProjects()`(orgKey·조직 이름 포함)로 만들고, 조직 이름 displayName은 U3 조직 목록에서 같은 방식으로 받는다 |
| NFR6.64 같은 결과 | 정렬 비교 함수는 끝까지 정해진 순서(숫자 → 날짜 → 코드 단위 글자 비교). 서버는 요청마다 `now()`를 한 번 읽어 계산 함수에 넘김(시험은 `now` 주입) |
| NFR6.65 시간 일치 | 단위 시험: `periodIntentTotal(runs, now, -Infinity, Infinity)` = `intentTotal`(끝나지 않은 실행이 없을 때). 통합 시험: 샘플 스냅샷의 끝난 인텐트들에서 요약 값 = U4 `/decisions/totals`. 조직 줄 합 = 전체(반올림 전) |
| NFR6.66 깨진 값 | 깨진 처리 기록은 건너뜀, `reportPeriod`가 깨지면 null → 지난주, completedAt 없는 완료 → completedWithoutTime, U5 정보 없음 → null. 계산 함수는 던지지 않고, 라우트는 예상 밖 오류만 U1 500 처리 |
| NFR6.67 내보내기 실패 | `render.ts` 전체를 try로 감싸 Blob이 만들어진 뒤에만 내려받기 시작. 실패면 오류 알림(U1 `useNotices`) + 버튼 다시 활성 |
| NFR6.68 앞 단위 그대로 | C12 기존 함수는 고치지 않고 새 함수만 더함(U4 시험 그대로). 생성기: 새 항목은 DEMO_INTENTS 맨 끝, 새 선택 필드(`reviewVerdicts`, `findings`)는 그 항목에만 — 기존 항목 경로의 난수 소비는 그대로. 생성 전후 기존 샘플 기록 파일 해시 비교(U7과 같은 절차), `demo:audit:check` |
| NFR7.18~NFR7.19 | Cloudscape Tabs·SegmentedControl·Button(키보드 기본), 막대는 `role="img"` + `aria-label`(값 글자) + 옆 표, 내보내기 버튼 `loading`(aria-busy), 결과는 U1 LiveRegion. 문구 `u8.*` ko·en, 시험이 키 같음 확인 |
| NFR8.8 시간대 | `calc/period.ts` `dayStartMs(date, timeZone)`: 그날 UTC 기준 앞뒤 하루 안의 정시 후보들 중 `Intl.DateTimeFormat`으로 본 그 시간대의 날짜가 date인 가장 이른 순간을 고름(분 단위 오프셋 시간대는 후보를 15분 간격으로) — 없는 자정이면 첫 유효 시각, 두 번이면 첫 번째가 저절로 나옴. 후보 간격은 늘 15분. 후보가 하나도 없으면(그 시간대에 그 날짜가 없음, 예: Pacific/Apia 2011-12-30) 400 INVALID_INPUT(field from 또는 to). 두 번 자정인 날의 앞날 끝에서 되풀이되는 시간(예: Havana 2026-10-31의 23시대 두 번째)은 다음 날 칸에 들어간다(다음 날 시작 = 첫 번째 00:00) — 시험 숫자에 넣음. 시간대는 `main.ts`가 시작 때 한 번 정해(`options.timeZone ?? Intl 기본값`) U4(`DecisionIndexOptions.timeZone`)·U5(`CostLedger` 옵션)·U8에 같은 값을 넘긴다 — 지금은 U4·U5가 각자 Intl 기본값을 쓰고 U4가 U5보다 먼저 만들어지므로 값을 먼저 정하는 한 줄을 더함(만드는 순서는 그대로). 시험은 구성 요소에 timeZone을 직접 넣고 NFR8.8의 날짜·기대 숫자를 고정 |
| NFR9.15 커버리지 | `vitest.config.ts`: thresholds에 `src/server/u8-reports-analytics/calc/**`와 `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` 줄 95, `coverage.exclude`에 `src/web/u8-reports-analytics/export/render.ts`, server·web 프로젝트 include에 `tests/u8-reports-analytics/**` |
| NFR10.10 빈 상태 | 탭마다 Cloudscape 빈 상태 + 문구 키(NFR10.10 목록) |
| NFR11.10 경계 | ESLint 블록(security-design NFR5.10) + `tests/u8-reports-analytics/server/lint-boundaries.test.ts`(`lintText`, U5~U7 방식) |

## Assumptions & Open Questions

None.
