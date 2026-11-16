# 기술 선택과 그 밖의 비기능 요구 — U39 u39-screens-shell-dashboard

> 입력: `construction/u39-screens-shell-dashboard/functional-design/{functional-spec,rules,frontend-components}.md`, `inception/requirements-analysis/requirements.md`(NFR4·NFR5·NFR6·NFR7·NFR9·NFR11·NFR12), 코드 지식 베이스 `technology-stack.md`, `vitest.config.ts`(PATH_TARGETS 67, perf 9파일), `eslint.config.js`(경계 메시지 52), U38 부품(`TableViewToggle`, `TintedBadge`), U3 `onboarding.ts`(닫은 기록 선례), CI 시간(U33 푸시 실행 43687248812: verify Node 22 19분 43초, e2e Node 22 17분 42초·Node 24 12분 58초).

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 폭 판단 | `window.matchMedia` + change 구독, 훅 하나 | 새 의존 없음, U21 선례(`initialNavigationOpen`) |
| 여러 상단 항목 | registry `topBarItems` 선택 필드 | 셸이 단위를 가져오지 않는 경계 그대로 |
| 닫은 기록 | localStorage 한 키(U3 onboarding 모양) | Q1 A, 서버 변경 없음 |
| 정보 안내 | Cloudscape `Popover`(custom trigger) + `Icon` | P3, SG-12. 새 아이콘 팩 없음 |
| 두 줄 배치 | Cloudscape `Grid` | 정해진 경계 s = 912px |
| 표로 보기 | U38 `TableViewToggle` | SG-36, 목업 Q4 A |
| 엷은 배지 | U38 `TintedBadge` | SG-22 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR4.391 | 새 문구는 모두 ko·en 쌍이고, 그 단위의 접두사(`u1.shell.`, `u2.top.`, `u7.notice.`)를 따른다. 시연 장면 1의 강조 이름·말은 ko·en을 함께 바꾼다. 지우는 요약 줄 문구 키는 두 묶음에서 함께 지운다. | 문구 쌍 시험(각 단위의 기존 쌍 시험에 더함) |
| NFR5.391 | 숫자의 값·뜻·계산과 API 응답 모양은 바뀌지 않는다. 히어로 카드 4장의 값, 자세한 숫자 9장의 값, 절감 금액, 감사 가능성 값이 그대로다. 기존 시험의 기대값이 바뀌면 이유를 적고 단언 수를 유지한다. 대상은 functional-spec.md 5절 표다(준비 신호 이동 11파일 포함). | 코드 요약의 전/후 표(파일별 `expect(` 수) |
| NFR6.391 | 실패에 안전하다. matchMedia가 없거나 오류면 넓은 모양이다. localStorage 읽기 실패면 Alert가 보인다. 쓰기 실패면 앱 실행 동안 메모리로 닫힌다. 리드·자리 부품이 실패해도 대시보드의 다른 칸과 준비 신호(조직 목록)는 그대로다. 시연 장면 1의 강조 대상이 아직 없으면 지금 장면 규칙("강조할 곳을 찾지 못함")을 따른다. | 화면 시험(각 실패 주입) |
| NFR9.391 | 줄 커버리지 80%, 경로 목표 95%다. 상단 항목을 합치고 정렬하는 함수(`topBar`와 `topBarItems`를 한 목록으로, 같은 순서면 등록 순서와 배열 순서)는 새 순수 파일 `src/web/app-shell/top-bar-items.ts`에 둔다. 이 파일은 경로 목표에 더하고 이 단위가 소유한다(PATH_TARGETS 67 → 68). 변경(2026-11-15, NFR Design 검토): 닫은 기록 저장소 함수 `src/web/u7-demo/sample-notice-storage.ts`도 더해 67 → 69다(nfr-design/logical-components.md 2절). `useTopBarNarrow` 훅은 가짜 `matchMedia` 화면 시험으로 덮고 경로 목표에 넣지 않는다. 고치는 공유 경로는 소유 단위 실행에서 기존 목표를 지킨다. | `npx vitest run --coverage tests/u39-screens-shell-dashboard`, 소유 단위 한정 실행 |
| NFR9.392 | 시험의 양과 종류는 Standard다. 폭 행렬 e2e는 한 명세 안에서 한다. 상태 여덟 가지를 한 번씩 불러온다(ko·en × 샘플 + self·실제 × 읽지 못한 기록 있음·없음). 불러온 뒤 창 폭 네 가지(900·1023·1024·1440)만 바꿔 잰다. 전환 실패 두 칸(900·1024, en)을 더한다. 가짜 응답의 범위는 이렇다. (1) `/status`: 데이터 모드는 `settingsDataMode`와 `meta.dataMode`, 읽지 못한 기록은 `unreadableLines`로 바꾼다. 전환 실패는 `state: 'failed'`에 서로 다른 `settingsDataMode`·`meta.dataMode`를 주면 된다(`switchStateOf`가 실패로 판정, U31 e2e의 `status()` 도우미 선례). (2) `/demo/featured`: 샘플 안내 칸에서 `targets.mode: 'demo'`, `selfIncluded: true`. 실제 모드 가짜는 U2가 `/sources`를 더 부르는데, 지금 데모 서버가 200을 주므로 `watchProblems`에 걸리지 않는다. 언어·테마는 `tests/e2e/helpers/settings.ts`의 `chooseSetting`으로 바꾸고 `afterAll`에서 처음 값으로 되돌린다(다른 명세로 새지 않게). 어림 시간은 불러오기 8회 × 약 2초 + 폭 재기 34회 × 약 0.2초 + axe 10회(5묶음 × 두 테마) × 약 2.5초로 약 49초다. 변경(2026-11-15, NFR Design 검토): NFR Design이 서버 설정을 바꾸지 않도록 언어·테마도 가로채고 폭 행렬을 가장 긴 조합으로 줄였다. 그래서 불러오기 11회(폭 6 + axe 묶음 5), 약 58초가 원본 값이다(nfr-design/performance-design.md 4절). 이 단위의 새 시험이 CI의 두 작업(verify, e2e) 가운데 어느 쪽도 1분 넘게 늘리지 않는다. 기준은 U33 푸시(실행 43687248812)의 Vitest Duration과 e2e 시간이다. 실측 어림이 1분을 넘으면 기준을 고치지 않고 명세를 나눈다. | `npm run verify`, CI 시간(코드 요약 어림 → 푸시 뒤 실측) |
| NFR11.391 | 경계 그대로다. 셸은 어느 단위도 가져오지 않는다. U3은 U8·U10·U11을 가져오지 않는다. U7 밖은 U7을 가져오지 않는다. 새 ESLint 경계는 없다(메시지 52 그대로). | 린트, 기존 경계 시험 |
| NFR12.391 | 이 단위는 측정(진입 전/후, Popover·Grid 진입 여부, 청크 바이트)과 기대값 이동표, 폭 어림의 실측을 코드 요약에 남긴다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR10(비용 통제): 바깥 호출이 없다.
- 서버 쪽 NFR1·NFR6(서버 시간·서버 신뢰성): 서버를 바꾸지 않는다.
