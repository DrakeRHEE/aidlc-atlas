# 논리 구성 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `nfr-requirements/`(열린 항목 5개 포함), `functional-design/`(BR129~BR130), C35·C30.

## 부품 지도

| 부품 | 파일 | 이 단위가 하는 일 | 실패 격리 |
|---|---|---|---|
| 귀속 조합(새, 순수) | `src/server/u4-decisions-time/timeline/plugin-attribution.ts` | 슬러그 → 노드 맵 1회(같은 슬러그는 첫 노드 승), 실행·체크리스트 귀속, `meta.pluginStages`를 체크리스트·실행 슬러그로 한정(NFR1.177) — **PATH_TARGETS [u17-gantt-plugin-stages] 새로 추가**(29 → 30) | 총함수(NFR6.171) |
| 타임라인 배관 | `src/server/u4-decisions-time/index.ts`(`intentsOf`), `timeline/{types.ts,build.ts}`, `routes.ts` | `TimelineIntent.pluginNodes` 신설(그 워크스페이스 `.claude` 하니스에서), `buildTimeline`이 귀속을 1회 계산해 **`Timeline.pluginStages`**(자기 필드 — `TimelineMeta`가 아니다, 검토 R-4)로 담고 `/stages` 라우트가 그 자리에서 `meta.pluginStages`로 붙임. `/events`·`/outputs` 응답 불변 | 캐시 재사용 시험(`IndexSlot.builds`), `/events` meta 불변 시험 |
| 응답 | `src/server/u4-decisions-time/routes.ts`, `src/shared/contracts/decisions.ts` | `StageRun.pluginAttribution`·`meta.pluginStages` 선택 필드 둘(C35), `DECISIONS_REQUIRED_FIELDS` 불변 | 기존 응답 모양 시험 단언 불변 |
| 묶기(새, 순수) | `src/web/u4-decisions-time/timeline/gantt-groups.ts` | 다섯 + 끝 "기타" 묶음(대소문자 무시), 단계 수·경과 합(`stage`·`head` 행만) — **PATH_TARGETS [u17-gantt-plugin-stages] 새로 추가**(30 → 31) | 총함수(NFR6.173), 불변식 시험(NFR6.174) |
| 간트 모델 | `src/web/u4-decisions-time/timeline/gantt-rows.ts` | `GanttModel.groups` 추가(묶기 호출 한 줄), `GanttRow`에 선택 필드 `attribution?` 하나 추가(검토 M-1), 네 번째 인자 `pluginStages = []`(기본값으로 기존 호출 불변), `!entry` 자리에서 귀속 있는 계획된 단계만 `bars: []` 행으로 되살림(BR130.6). **소유자는 `[u11-intent-detail]` 그대로**(검토 R-1 — U17 단독 실행으로 95% 실측될 때만 예외) | `axisOf`와 나머지 `GanttRow` 필드 불변 |
| 간트 화면 | `src/web/u4-decisions-time/timeline/GanttTimeline.tsx` | 묶음 머리(버튼·`aria-expanded`·`aria-controls`·Enter·Space), `[모두 접기]`/`[모두 펼치기]`, 한 줄 행(페이즈 칩 제거), ⬢·테두리·배지·`(지금 꺼짐)`, 접힌 행은 보이는 행 필터에서 빠져 키보드 순서에서도 제외 | 축 불변, 표로 보기·툴팁 불변 |
| 시각 부품 | `src/web/app-shell/visual/{colors.ts,semantic-colors.css,messages.ts}` + 새 배지 부품 | `plugin.stage` 의미 한 줄 + `ColorRange` `'plugin'` + CSS 두 블록 + ko·en 이름 + 개수 단언 27→28(observability-design의 목록 — 검토 M-2), 배지 부품 1개 | 대비·CSS 일치·문구 시험(NFR3.173) |
| 문구 | 간트 쪽 `messages.ts` ko·en | 배지·`(지금 꺼짐)`·모두 접기·머리 `(n)`·`경과 x h`. 페이즈 라벨·"기타"는 재사용 | — |

## 시험 구성 (NFR9.171~172)

- **두 새 파일은 U17 시험이 직접 가져와 호출한다**(검토 R-7) — `buildGanttRows`를 거친 U11 시험에 기대지 않는다. 그래야 경계 분기(중복 슬러그·빈 문자열·`enabled` 생략·노드 없음 / 공백·대소문자·`null`·낯선 값·빈 묶음 생략)를 U17 소유 커버리지로 덮는다.
- `tests/u17-gantt-plugin-stages/server/` — 귀속 네 경우·경계·총함수, 슬러그 맵 1회·조회 횟수(노드 2,000개), `meta.pluginStages` 한정, 캐시 재사용, 읽기 문제 불변, 해시 불변.
- `tests/u17-gantt-plugin-stages/web/` — 묶음 구성·순서·대소문자·낯선 값(묶음 6개 이하)·단계 수·경과 합 불변식, 접기(ARIA·키보드·축 불변), `[모두 접기]`, 한 줄 행, ⬢·배지·`(지금 꺼짐)`, 막대 없는 계획된 행.
- `tests/e2e/u17-gantt-plugin-stages/` — 샘플 studio 인텐트의 돈 플러그인 단계·계획된 단계, 묶음 접기·펼치기, axe 라이트·다크 × 3상태.
- `vitest.config.ts`: server·web include 추가, `PATH_TARGETS` **29 → 31**(`plugin-attribution.ts`·`gantt-groups.ts`) + `tests/u10-visual-kit/server/vitest-config.test.ts` 개수·키 순서 동기화(값만).
- 기존 시험 이동: FD 4절 표 — `gantt.test.tsx`(34)·`gantt-rows.test.ts`(22)·`gantt-perf.test.ts`(4)·`detail-tabs.spec.ts`(39)는 값·선택자만, `decisions.spec.ts`(44)·`demo.spec.ts`(37)는 불변 확인. 파일별 전후 단언 수를 코드 요약에.
- 기존 `gantt-perf.test.ts`에 계획된 행 200개 케이스를 더한다(같은 한도).
- **새 실행 의존 없음**(NFR10.172): 배지·색은 이미 있는 Cloudscape·VisualKit 부품으로 만든다 — `package.json` diff가 비어 있음을 코드 요약에 적는다(검토 R-6).

## 열린 항목 해소 (nfr-requirements의 5개)

1. 새 순수 파일 둘: `plugin-attribution.ts`(server)·`gantt-groups.ts`(web) — 위 지도대로 확정.
2. 같은 슬러그 중복 노드: **첫 노드 승**(맵 구성 때 덮어쓰지 않음), 던지지 않음.
3. `meta.pluginStages` 범위: 체크리스트·실행 슬러그와 일치하는 노드만(NFR1.177). **FD의 BR129.2는 "하니스의 모든 노드"라고 적었으나 이 좁은 범위가 기준이다**(검토 R-5 — FD rules.md에 정정 메모를 남기고 코드 요약에도 적는다).
4. 귀속 입력 경로: 스냅샷 → `intentsOf()` → `TimelineIntent.pluginNodes` → `buildTimeline`.
5. 플러그인 색: `colors.ts`의 `SEMANTIC_MEANINGS` 표에 한 줄 + 기존 색과 다름 단언 1건.

## Assumptions & Open Questions

- 없음.
