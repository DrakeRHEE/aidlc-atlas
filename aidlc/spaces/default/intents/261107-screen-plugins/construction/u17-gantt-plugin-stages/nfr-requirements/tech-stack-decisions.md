# 기술 선택·품질 기준 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `functional-design/`, `inception/requirements-analysis/requirements.md`(NFR7 호환, NFR9 품질, NFR10 의존, NFR11 유지보수), team.md(Testing Posture·Code Style), 지금 `vitest.config.ts`(`PATH_TARGETS` 29곳, `gantt-rows.ts` 소유자 `[u11-intent-detail]`).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR7.171 | 호환: 응답 확장은 **선택 필드 둘**(`StageRun.pluginAttribution`, `meta.pluginStages` — C35)뿐이고 `DECISIONS_REQUIRED_FIELDS`는 **불변**이다. 기존 `StageRun.phase`·체크리스트 `phase`의 출처와 뜻도 불변(BR129.4). 다른 C5 경로(`/events`·`/outputs`)는 손대지 않는다 | 기존 응답 모양 시험 그대로 통과(단언 불변) |
| NFR7.172 | 화면 구조는 바꾸되 지난 시험이 확인하던 내용은 새 위치의 시험으로 옮기고 **단언 수를 줄이지 않는다**: `gantt.test.tsx`(34)·`gantt-rows.test.ts`(22)·`gantt-perf.test.ts`(4)·`tests/e2e/u11-intent-detail/detail-tabs.spec.ts`(39)는 값·선택자만 이동하고 파일별 전후 단언 수를 코드 요약에 적는다. `decisions.spec.ts`(44)·`demo.spec.ts`(37)는 간트 행을 읽지 않으므로 **불변 확인**이다 | 파일별 전후 단언 수 표 + 전체 시험 통과 |
| NFR7.173 | 시연 선택자 `u4-timeline`과 시연 가이드 8장면은 그대로 동작한다 | 장면 e2e 그대로 통과 |
| NFR9.171 | 시험: server — 귀속 네 경우·경계·총함수·캐시 재사용·읽기 문제 불변·해시 불변·노드 200개 규모. web — 묶음 6개 구성·순서·단계 수·경과 합·접기(ARIA·키보드)·`[모두 접기]`·한 줄 행·⬢·배지·`(지금 꺼짐)`·막대 없는 계획된 행. e2e — 샘플 studio 인텐트의 돈 플러그인 단계와 계획된 단계, 묶음 접기, axe 라이트·다크 × 3상태. 폴더 `tests/u17-gantt-plugin-stages/{server,web}/`·`tests/e2e/u17-gantt-plugin-stages/` include 추가 | `npm run verify` |
| NFR9.172 | 경로별 95% — **기본은 새 순수 파일 둘을 U17 소유로 더하는 것이고, `gantt-rows.ts`의 소유자는 `[u11-intent-detail]` 그대로 둔다**(검토 R-1). 그 파일은 207행에 막대·단위 행·축 같은 기존 코드가 대부분이라, U17 시험만으로 전체를 95% 덮으려면 U11 시험을 복제해야 하고 그것은 team.md의 소유 단위 정의와 맞지 않는다. 그래서 묶기 계산과 귀속 조합을 각각 새 순수 파일로 분리해 **그 두 파일만** U17 소유로 넣는다: `src/web/u4-decisions-time/timeline/gantt-groups.ts`와 `src/server/u4-decisions-time/timeline/plugin-attribution.ts`(이름·분리 범위는 설계에서 확정). `PATH_TARGETS` 단위 수는 **29 → 31**이 된다. `gantt-rows.ts`의 소유자를 더하는 것은 예외이며, U17 단독 실행에서 그 파일이 95% 이상임을 **실측해 코드 요약에 적을 때만** 한다 | `vitest.config.ts` + `tests/u10-visual-kit/server/vitest-config.test.ts`(키 순서·개수 동기화 — `PATH_TARGETS`를 고칠 때마다 필요) + U17 단독 실행 커버리지 |
| NFR10.172 | 새 실행 의존 없음. 배지·색은 이미 있는 Cloudscape·VisualKit 부품으로 만든다 | `package.json` diff 비어 있음 |
| NFR11.172 | 코드 위치: 귀속 조합은 `src/server/u4-decisions-time/timeline/plugin-attribution.ts`(새 순수 파일), 묶기는 `src/web/u4-decisions-time/timeline/gantt-groups.ts`(새 순수 파일, `gantt-rows.ts`가 불러 씀), 플러그인 색 토큰·배지 부품은 `src/web/app-shell/visual/`, 계약 모양은 `src/shared/contracts/decisions.ts`(U17 소유 — C35) | NFR11, components.md |

## NFR 설계로 넘기는 열린 항목 (검토 R-7 — 한곳에 모음)

1. 새 순수 파일 둘의 정확한 경계와 이름(`gantt-groups.ts`·`plugin-attribution.ts`) — NFR9.172의 소유자 추가가 여기에 달려 있다.
2. 같은 `.claude` 안에 같은 슬러그 노드가 둘 이상일 때의 순서 규칙(첫 노드를 쓰고 던지지 않음 — NFR6.171과 정합).
3. `meta.pluginStages`에 실을 범위(NFR1.177 — 체크리스트·실행 슬러그와 일치하는 노드만).
4. 귀속 입력(`pluginStageNodes`)이 U4에 닿는 경로: 스냅샷 → `intentsOf()` → `TimelineIntent.pluginNodes`(검토 R-4).
5. 플러그인 색 토큰을 `SemanticMeaning` 표에 더하는 자리와 기존 색과의 구별 확인(NFR3.173).

## Assumptions & Open Questions

- [assumption] 두 새 파일로 나누면 `gantt-rows.ts`의 순수 함수 성질과 U11 소유 커버리지는 그대로 유지된다(묶기 호출 한 줄만 는다).
