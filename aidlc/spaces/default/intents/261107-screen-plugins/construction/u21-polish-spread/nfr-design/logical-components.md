# 논리 구성 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `nfr-requirements/`(열린 항목 4개 포함), `functional-design/`(BR131~BR133), C39·C34.

## 부품 지도

| 부품 | 파일 | 이 단위가 하는 일 | 실패 격리 |
|---|---|---|---|
| 확산 계산(새, 순수) | `src/server/u8-reports-analytics/plugin-spread.ts`(`calc/**` **밖**) | BR131.1 두 분기(쓰는 쌍 + 판정 가능 0인 조직은 열 목록대로), 조직별 judgeable·unknownCount, 정렬 — **PATH_TARGETS [u21-polish-spread] 새로 추가**(31 → 32) | 총함수(NFR6.211) |
| 분석 배관 | `src/server/u8-reports-analytics/index.ts` | `GovernanceDoor`에 `aidlcAdoption` 추가, 종류 분기에 `plugin-spread`(규칙 확산처럼 `decisions.view()` 건너뜀), 호출은 "await 없음" 구간 **앞**, 기존 분석 캐시 재사용 | 409 그대로 전달(NFR6.213) |
| 라우트·계약 | `src/server/u8-reports-analytics/routes.ts`, `src/shared/contracts/reports.ts` | `ANALYTICS_KINDS` + `plugin-spread`(값 추가만, `PERIOD_ANALYTICS`에는 넣지 않음 → `from`·`to` 400), C39 응답 모양 | 기존 404·400·409 시험 불변 |
| 확산 탭(새, 지연) | `src/web/u8-reports-analytics/spread/`(새 폴더) + `ReportsPage.tsx`의 `React.lazy` 경계 | 다섯째 탭 본문: 줄 형식 `3/4 (75%)`·`— (분모 0)`·확인 불가, 빈 상태, 오류·다시 시도 — **새 청크 `plugin-spread`**(vite 그룹 + `check-bundle.mjs` 등록) | 청크 실패는 탭 자리에 머물고 다시 시도 |
| 탭 틀·경로·문구 | `ReportsPage.tsx`, `paths.ts`, `messages.ts` | 탭 id 추가(새로 고쳐도 유지), ko·en 문구 — 진입에 남음 | 다른 탭 불변 |
| 앱 틀 폭 판정 | `src/web/app-shell/ShellLayout.tsx` | `navigationOpen` 초기값을 `matchMedia('(min-width: 1600px)')` **1회**로(지연 초기화), 리스너 없음, `matchMedia` 없으면 펼침 | 렌더 실패 없음(NFR6.212) |
| 위 표시줄 | `src/web/u2-ingestion/TopBar.tsx` | `[시연 시작]` 줄바꿈 금지·축소 금지(U7 쪽 CSS), 마지막 읽기를 `[다시 읽기]` 항목의 **`secondaryText`**로 이동(`description`은 설치 버전에서 효과 없음 — 검토 R-1; test id는 붙일 수 없어 시험은 메뉴 안 글자로 확인) | 읽기 문제 경고는 표시줄에 남음 |
| 표 | 지금 Cloudscape `Table` 그대로 | 열 6개 유지·표 안 가로 스크롤(기본 동작 확인), 문서 가로 스크롤 0 | 표 바깥 레이아웃 불변 |
| 묶음 설정 | `vite.config.ts`, `scripts/check-bundle.mjs` | 새 청크 판정 함수 + 그룹, `CHART_CHUNKS`에 `plugin-spread` 한도 등록(실측 확정) | 진입 한도 709,610B 불변 |
| 시험 대역 | `tests/u8-reports-analytics/fixtures/{u8-setup.ts,synthetic.ts}` + `scale.test.ts`의 `setupOf` | `DoorOptions`에 요약 선택 필드 + 가짜 `governance`에 `aidlcAdoption`(즉시 반환), `synthetic.ts`의 `SyntheticWorld`에 결정적 요약 선택 필드, `setupOf`가 그 값을 문 옵션으로 넘김 — 세 곳 모두 선택 필드라 기존 호출 불변(검토 R-2) | 기존 U8 시험 불변 |
| 공용 e2e 헬퍼 | `tests/e2e/helpers/`(새 파일) | `watchProblems`를 꺼냄 — 감시 시작 시점 규칙 포함 | 4xx를 일부러 내는 시험과 분리 |

## 시험 구성 (NFR9.211~212)

- `tests/u21-polish-spread/server/` — 확산 계산 전 조합·경계·총함수(두 분기), 400·404·409, 두 경로 값 일치, 해시 불변, 교차 순서 `aidlcBuilds` 1, 순수 접기 2,000×50.
- `tests/u21-polish-spread/server/perf/` — NFR1.218(실제 U6, cold 1,000ms·warm 300ms·4MB). **`perf` 그룹**에 넣는다(server exclude + perf include, `fileParallelism: false`).
- `tests/u21-polish-spread/web/` — 탭 다섯·경로·문구, 줄 형식·빈 상태, 설정 메뉴의 마지막 읽기(메뉴 열기 포함), 폭 판정 1회·리스너 0회·`matchMedia` 없음, 지연 경계 로딩/실패/재시도.
- `tests/e2e/u21-polish-spread/` — 확산 탭 흐름, 900px 네 화면(문서 스크롤·표 안 스크롤·시작 버튼 한 줄·사이드바 접힘), 콘솔 오류 0건(바뀐 화면 전부), axe 라이트·다크.
- `vitest.config.ts`: server(`server/**/*.test.ts` + `web/**/*.test.ts`)·web(`web/**/*.test.tsx`)·perf include 추가, `PATH_TARGETS` **31 → 32** + `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수(31→32)·시험 이름·주석 표 동기화.
- 기존 시험 이동: FD 4절 표 — 파일별 전후 단언 수를 코드 요약에. **위험 항목**: `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`는 사이드바 접힘으로 900px 폭이 달라지므로 다시 돌려 확인하고 필요하면 값만 이동.

## 열린 항목 해소 (nfr-requirements의 4개)

1. 새 탭 본문은 **지연** — 새 청크 `plugin-spread`(performance-design 3절).
2. 설정 메뉴 모양은 **`[다시 읽기]` 항목의 `secondaryText`**(observability-design — `description`은 deprecated로 효과 없음, 비활성 항목 신설 없음).
3. 확산 계산 파일은 `PATH_TARGETS`에 **더한다**(31 → 32).
4. 폭 판정은 지연 초기화 + `matchMedia` 1회, 시험은 스파이로 호출 1회·리스너 0회.

## Assumptions & Open Questions

- 없음.
