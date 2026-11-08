# 코드 요약 — U21 플러그인 확산·좁은 화면·콘솔 오류

- **단위 시작 커밋**: `eb2fa486d9d0c8cc4a62031502d5be0cfb4ac3ca`
- **방법**: test-after (Testing Contract `sha256:43c2635620c9b062e0a4b1a1482ddad4061c9cfdf78a136c59723786bcb10a7a`) — 층마다 구현 뒤 같은 단위 안에서 그 층의 시험을 작성·실행했다.

## 1. Step 1 기준선 (폭 900, 구현 전, 커밋 eb2fa48)

| 측정 | 값 |
|---|---|
| 문서 가로 넘침 `/` | scrollWidth 900 = clientWidth 900, 넘침 0 |
| 문서 가로 넘침 `/explore` | 넘침 0 |
| 문서 가로 넘침 플러그인 적용 현황 탭 | 넘침 0 |
| `[시연 시작]` | 높이 38px, line-height 16.1px → **두 줄로 꺾여 있었음** (한 줄이면 ≈28px) |
| 사이드바 | 900px에서 **펼쳐져 있었음** |
| 진입 묶음 | **702,963B** gzip (한도 709,610B) |

→ 표(문서 넘침)는 기준선에서 이미 문제가 없어 **확인만 하고 고치지 않았다**(계획의 가정 그대로). 고친 것은 `[시연 시작]` 줄바꿈(`.u7-top__control`에 `white-space: nowrap; flex-shrink: 0`)과 사이드바 초기 접힘뿐이다. 보고 확산 탭은 이 시점에 없었고, 탭이 생긴 뒤 첫 빌드의 e2e(900px 네 화면)에서 넘침 0을 재어 확인했다.

## 2. 구현 요지

- **층 1 (BR131.1~131.2)**: `src/server/u8-reports-analytics/plugin-spread.ts`(새, `calc/**` 밖) — `spreadRows(summary, orgNameOf)` 총함수, 프로젝트 1회 순회, 두 분기(쓰는 쌍 adopted≥1 + 판정 가능 0·확인 불가 >0 조직은 C34 열 목록대로), 정렬 orgName→orgKey→plugin. 서버는 나누지 않고 정수 셋만 보낸다. 조직 이름 대체 라벨 `조직 없음`(서버측 한국어 라벨은 summary.ts의 `미분류` 선례). 계약: `ANALYTICS_KINDS` 끝에 `plugin-spread` 추가, `PluginSpreadRow`/`PluginSpreadAnalytics`, `REPORT_REQUIRED_FIELDS.PluginSpreadRow` 추가(기존 목록 불변).
- **층 2 (BR131.3, C39)**: `GovernanceDoor`에 `aidlcAdoption` 추가(U8은 여전히 U6 문만 사용), `index.ts` 분기 — `plugin-spread`는 `decisions.view()` 건너뜀, `aidlcAdoption(id)` 호출은 `listProjects()` **앞**, 스냅샷 재확인 뒤 "await 없음" 구간 유지, 기존 분석 캐시 재사용. **`takesPeriod` 식(237행) 무수정** → `from`·`to`가 있으면 저절로 400. 가짜 문 셋 확장(전부 선택 필드, 기존 호출 불변): `u8-setup.ts` `DoorOptions.adoption` + 가짜 `aidlcAdoption`(즉시 반환), `synthetic.ts` `SyntheticWorld.adoption`(결정적 2,000×50 요약), `scale.test.ts` `setupOf`가 전달. u13 `chart-doors.ts`의 governance 대역에도 같은 메서드(빈 요약)를 더했다(문 확장의 필연 파급).
- **층 3 (BR131.4)**: 탭 본문 `src/web/u8-reports-analytics/spread/index.tsx`(줄 형식 `3/4 (75%)` 반올림 정수·`— (분모 0)`·`확인 불가 n`, 빈 상태 `합성된 플러그인 없음`) + 지연 경계 `SpreadTabBoundary.tsx`(U16 방식: React.lazy 고정 import + Suspense + 오류 경계 + 다시 시도). `paths.ts` `REPORT_TABS`에 여섯째 값, `messages.ts` ko·en 키 9쌍. 요청·오류·재시도는 기존 `AnalyticsPanel` 경로 재사용(기간 없음, 규칙 확산과 같음).
- **층 4 (BR132.1~132.2)**: `ShellLayout` `useState(initialNavigationOpen)` — `matchMedia('(min-width: 1600px)')` 지연 초기화 1회, 리스너 없음, 없거나 던지면 펼침(헬퍼를 export해 결함 분기를 직접 시험). 마지막 읽기는 `[다시 읽기]` 항목의 **`secondaryText`**로 이동(`description`은 deprecated·무효, `dataAttributes`는 testid 예약 → 시험은 열린 메뉴 안 글자로). 읽기 문제 경고는 표시줄에 남는다.
- **층 5 (BR133.1~133.2)**: `watchProblems`를 `tests/e2e/helpers/problems.ts`로 통째 이사(+경고 수집용 `watchWarnings`), `ensureNavigationOpen`을 `tests/e2e/helpers/navigation.ts`에 신설. `tests/e2e/u21-polish-spread/spread-polish.spec.ts`(channel chromium): 확산 탭 두 분기·빈 상태·주소 유지, 900px 네 화면 넘침 0·시작 버튼 한 줄(≤32px)·사이드바 접힘, 바뀐 화면 7곳 콘솔 오류·페이지 오류·4xx/5xx 0건, axe 라이트·다크(줄 있음·빈 상태·900px 대시보드·인텐트 목록) 등급 무관 0건.

## 3. 청크 한도 실측 근거

- vite 그룹(`spread/` 폴더 판정, priority -2)과 `CHART_CHUNKS` 등록을 **같은 변경**에 넣고 임시 한도 61,440B로 첫 빌드 → **실측 558B gzip / 1파일**(Cloudscape Table 모듈은 이미 진입에 있어 청크에는 탭 본문만 남음).
- 한도는 **4,096B로 조임**: 실측의 약 7배 여유(문구·열 추가 흡수), 시작값의 1/15, 의존성이 청크로 새면(단위 KB) 즉시 걸리는 크기.
- 진입 묶음: **702,963B → 703,347B (+384B)**, 한도 709,610B 불변(목표 +1,000B 이하 충족).
- u13 `check-bundle-charts.test.ts` 가짜 manifest에 새 청크의 진입 `dynamicImports`·이름 청크·파일 내용을 더하고 경로 줄 단언 1건 추가(13→14, 기존 단언 유지).

## 4. perf 로컬 측정 (NFR1.218, 3회)

`tests/u21-polish-spread/server/perf/spread.test.ts` — 실제 U6+U3+U8, `synth-governance.ts` 2,000 프로젝트 × 50열(조직 10, `unknownOrg: 9` 신설 옵션으로 demo-org-9 전원 unknown):

| 회 | cold (한도 1,000ms) | warm (한도 300ms) | 응답 |
|---|---|---|---|
| 1 | 290.9 ms | 0.5 ms | 65,516 B (≤4MB) |
| 2 | 279.6 ms | 0.5 ms | 65,516 B |
| 3 | 275.3 ms | 0.5 ms | 65,516 B |

순수 접기 2,000×50(NFR1.212)은 단위 시험에서 한도(1초) 안. 교차 순서 `aidlcBuilds` 1은 양방향 모두 통과(NFR1.213).

## 5. PATH_TARGETS 32 근거

- 31 → **32**: `src/server/u8-reports-analytics/plugin-spread.ts`를 `[u21-polish-spread]` 소유로 추가(`calc/**` 소유자 불변). U21 범위 실행(`npx vitest run tests/u21-polish-spread --coverage`)에서 **lines 100%**(95% 기준 충족) — 자기 시험만으로 경로 전체를 덮는 소유 단위 조건 충족. `tests/u10-visual-kit/server/vitest-config.test.ts` 개수(31→32)·시험 이름·주석 표 동기화.

## 6. 시험 이동 표 (파일별 전후 단언 수 — 줄이지 않음)

| 파일 | 전 | 후 | 무엇을 어떻게 |
|---|---|---|---|
| `tests/u2-ingestion/web/top-bar.test.tsx` | 20 | 20 | 마지막 읽기 2개 시험: 메뉴를 먼저 열고 `top-bar-reload` 항목 글자로 같은 문구 확인(선택자·절차만; `top-bar-last-read` id는 Cloudscape 항목에 붙일 수 없어 소멸) |
| `tests/u2-ingestion/web/first-run-i18n.test.tsx` | 17 | 17 | `toBe('Re-read')` → `toContain('Re-read')` (항목이 secondaryText를 함께 담음 — 값만) |
| `tests/u14-polish-fixes/web/settings-menu.test.tsx` | 21 | 21 | 무변경(기존 단언이 모두 그대로 통과) |
| `tests/u8-reports-analytics/server/routes.test.ts` | 48 | 48 | 무변경 — `ANALYTICS_KINDS` 루프가 한 번 더 돌 뿐(실행 수만 증가) |
| `tests/u8-reports-analytics/server/scale.test.ts` | 6 | 6 | `setupOf`가 `adoption`을 넘김(절차만); 같은 루프가 새 종류까지 한도 안 통과 |
| `tests/u8-reports-analytics/web/{reports,pages,i18n}` | 44/17/9 | 동일 | 무변경 — 탭 수를 고정하는 단언이 없었다. i18n 짝 시험이 새 ko·en 키를 자동으로 덮는다 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 13 | 14 | 가짜 manifest에 plugin-spread 청크 추가 + 경로 줄 단언 1건 **추가**(기존 유지) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 49 | 49 | 값만(31→32, 이름·주석) |
| `tests/e2e/u14-polish-fixes/polish.spec.ts` | 42 | 42 | `watchProblems`를 공용 헬퍼 import로 전환(내용 동일), 메뉴 링크 사용 직전 `ensureNavigationOpen` 2곳(절차만) |
| `tests/e2e/u2-ingestion/ingestion.spec.ts` | 34 | 34 | 마지막 읽기 확인을 열린 설정 메뉴 글자로(같은 문구), `Re-read` 2곳 contains로(값만), 영어 메뉴 확인 앞 `ensureNavigationOpen`(절차만) |
| `tests/e2e/u9-traceability/trace.spec.ts` | 40 | 40 | 메뉴 사용 직전 `ensureNavigationOpen`(절차만) |
| `tests/e2e/u7-demo/demo.spec.ts` | 37 | 37 | 메뉴 확인 2곳 직전 `ensureNavigationOpen`(절차만) |
| `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | 57 | 57 | 사람 메뉴 사용 직전 `ensureNavigationOpen`(절차만) |
| `tests/e2e/u19-explorer-master-detail/explorer.spec.ts` | 52 | 52 | 가이드 복귀 2곳 직전 `ensureNavigationOpen`(절차만); **900×900 패널 시험은 배치 단언 교체**(아래 8절) |
| `tests/e2e/u8-reports-analytics/reports.spec.ts` | 59 | 59 | **계획의 여섯 파일 밖 추가 발견**: `getByRole('link', {name:'보고'})`가 `shell-navigation` 글자 검색에 안 걸렸던 같은 유형 — 측정 시작 전 `ensureNavigationOpen`(절차만, 1초 측정 구간 불변) |
| `tests/u1-walking-skeleton/web/setup.ts` (공용 jsdom 셋업) | — | — | matchMedia 심이 **1920px 데스크톱을 흉내**(min-width 질의만 true) — 이게 없으면 모든 웹 시험이 접힌 사이드바로 렌더돼 메뉴 단언 3건이 깨진다. U21 폭 시험은 자기 스파이를 주입해 양쪽 분기를 덮는다 |

새 시험: server 2파일(45 단언) + perf 1파일(9) + web 4파일(40) + e2e 1파일(24·7시험, axe 라이트·다크 포함).

계수 규칙(검토 R-1): 표의 수는 `expect(`가 단언으로 실행되는 호출 지점 수(헬퍼 안 반복 실행은 1회로 셈)다. 검토자의 기계적 `expect` 문자열 계수와 절대값이 다른 파일이 있으나(polish 42 vs 44, trace 40 vs 49 등) 전후 증감은 양쪽 모두 0 — 단언 수 유지 결론은 같다.

## 7. 남은 콘솔 경고 목록 (Q3 A — 기준 아님)

실제 브라우저(channel chromium)로 바뀐 화면 7곳(/plugins 탭 넷, /explore, 인텐트 상세 간트, /reports 확산 탭)을 돌며 수집: **경고 0건** (`U21 console warnings: none`). 콘솔 오류·페이지 오류·4xx/5xx도 0건.

## 8. 기대값을 고친 이유 (team.md — 단언 수 유지, 약화 없음)

- **U19 900×900 "하단 패널"** (`explorer.spec.ts`): 사이드바가 900px에서 접히며 본문 폭이 ~620px → 900px로 늘어, Cloudscape가 더 이상 분할 패널을 아래로 강제하지 않고 **옆으로** 연다(실측 box.y 138.8). 없어진 배치(아래, `box.y > 450`)만 확인하던 단언을 새 배치(옆, `box.x > 450`)를 확인하는 단언으로 교체(FD BR133.2 규칙). 패널 표시·내용 단언은 불변.
- **U18 900×900 대시보드**(위험 항목): 다시 돌려 **그대로 통과**(카드 2×2 `tops` 둘·가로 넘침 0 모두 이동 불필요).
- C39의 "no-store like its siblings"는 **형제와 같은 코드 경로**로 구현했다 — 기존 `/analytics/:kind`는 어떤 종류에도 cache-control 헤더를 달지 않으므로(응답 비변경 원칙), 새 종류도 같다. 응답은 스냅샷 키 캐시(서버 안 LRU)로만 재사용된다.

## 9. 전체 검증

- `npm run verify` **통과** (lint·형식, 타입 검사, 샘플 감사 검사, 시험+커버리지 전체 80% + 경로별 95% **32곳**, 끝-끝 전부, 묶음 크기 검사). 수치는 완료 보고에.
- `demo/` diff 비어 있음, `package.json` diff 비어 있음(새 실행 의존 없음), `.github` 무수정, CSP·`127.0.0.1` 바인딩 불변. 실제 사내 데이터 추가 없음(합성·데모만).
- 장면 8개 시연 흐름(u7 demo e2e)·시연 선택자 통과 확인.
