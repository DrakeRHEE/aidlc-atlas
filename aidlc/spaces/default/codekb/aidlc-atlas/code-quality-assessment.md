# 코드 품질 평가 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`, 2026-11-05. 시험·빌드·린트는 실행하지 않았다. 커버리지 수치는 `coverage/`(무시 대상)를 열지 않아 모르고, 설정된 기준만 적는다.

## 요약 평가 (좋음 / 보통 / 나쁨)

| 항목 | 평가 | 근거 |
|---|---|---|
| 이름 짓기 | 좋음 | 영어 식별자, 업무 용어 그대로(`StageRun`, `DecisionEvent`, `IntentAggregate`), 파일 이름이 책임과 맞음 |
| 함수 크기 | 보통 | 계산 함수는 짧고 순수하지만, 화면 컴포넌트(`DecisionGraph` 약 280줄 함수, `PeoplePage` 550줄 파일)와 U6 `index.ts`(653줄)는 크다 |
| 오류 처리 | 좋음 | record-reader는 출처마다 실패를 값으로 바꾸고 `ReadIssue`로 센다; 라우트는 `HttpError`로 고정 문장; 500 로그는 이름·코드만; 화면은 `ApiClientError` → 알림(requestId) |
| 시험 존재 | 좋음 | 단위마다 server·web 시험, 실제 형식 fixture, 성능·메모리·경계 린트 시험, 단위마다 e2e + axe + CSP |
| 중복 | 보통 | 날짜 형식 함수, `metaOf`, 요청 훅(`use-request.ts`, `slots/use-load.ts`, `use-report-request.ts`), 텍스트 정규화(`u3 directory/text.ts`, `u6 rules/text.ts`)가 단위마다 따로 있다 |
| 죽은 코드 | 좋음 | TODO/FIXME/HACK 0건, 주석 처리된 코드 블록은 보지 못함, `eslint-disable` 1건 |

## 시험

- **구성**: 시험 파일 142개(`tests/u<n>-*/server|web/*.test.ts(x)`), 끝-끝 명세 8개(`tests/e2e/<unit>/`), 시험 코드 약 29,000줄.
- **Vitest 프로젝트**: `server`(node, 화면 쪽 순수 `.ts` 시험 포함), `git`(forks, 가짜 HTTPS Git 서버, `NODE_EXTRA_CA_CERTS`), `memory`(forks, `--expose-gc`, rss 측정, 120초), `web`(jsdom + Testing Library, `matchMedia` 대체).
- **커버리지 기준**: v8, `src/**/*.{ts,tsx}`, 전체 줄 80%(팀 Testing Posture, 낮추지 않음), 경로별 95% 다섯 곳(시간 규칙, 비용 장부, U6 판정 규칙, U8 계산, U8 내보내기 형식). `export/render.ts`는 jsdom이 캔버스를 못 그려 제외하고 e2e가 덮는다.
- **e2e**: 실제 빌드 + `npm run serve`(임시 `ATLAS_DATA_DIR`, `ATLAS_DEMO_SELF=off`), chromium, 한국어, 1280×720, 순차 실행. 단계 시간 한도(CI는 2배). axe는 light·dark에서 돌리되 serious·critical 위반만 실패로 센다. CSP 위반은 콘솔과 `securitypolicyviolation` 이벤트로 모은다. **콘솔 오류 일반(예: 404 자원)은 검사하지 않는다.**
- **경계 시험**: `lint-boundaries.test.ts`가 ESLint를 프로그램으로 돌려 금지 import가 막히는지 확인한다.
- **계약 시험**: 응답 항목마다 `*_REQUIRED_FIELDS`를 확인한다(NFR9.8). U4 `i18n.test.ts`처럼 ko·en 문구 키가 같은지 확인하는 시험이 단위마다 있다.
- **시험 데이터**: `demo/workspaces/`(샘플 모드와 e2e 공용), 단위별 `fixtures/`, `real-shape/`(실제 형식을 줄인 지어낸 감사 기록·상태 파일). 깨진 기록·대용량·인증서는 시험 안 임시 폴더에서 만든다.

## 린트와 형식

- ESLint flat config(약 26KB): typescript-eslint 타입 인식, react·react-hooks, 그리고 이 앱의 아키텍처 규칙 대부분(모듈 경계, 읽기 전용, 시계 금지, 동적 RegExp 금지, 지연 묶음 import 위치).
- Prettier: `singleQuote`, `trailingComma: all`, `printWidth: 100`. `demo/`와 `real-shape/` fixture, AI-DLC 파일은 제외.
- `npm run lint` = `eslint . && prettier --check .`; `npm run typecheck`는 server·web·시험 설정 세 번.

## CI/CD

- 병합 전: 로컬 `npm run verify`(lint → typecheck → 샘플 감사 기록 검사 → 시험+커버리지 → e2e → 묶음 검사). 1인 개발, PR 없음.
- 병합 뒤: GitHub Actions가 `main` 푸시마다 Node 22·24로 같은 `verify`, 별도 `npm audit --audit-level=high`. 실패하면 고쳐서 다시 푸시(fix-forward).
- 묶음 검사(`check:bundle`): `markdown`·`report-export` 지연 묶음 150KB(gzip), 첫 화면에서 정적으로 닿지 않음.

## 문서

- `README.md`(한국어 약 43KB)가 실행, 데이터 폴더, 화면별 동작, 숫자 규칙(시간·비용·결정자), 보안 규칙, 환경 변수, 검사 명령, 폴더, 한계, 되돌리기를 담는다. 화면 표가 단위별로 덧붙여져 있어 길다.
- 소스 머리 주석이 BR·NFR·AC·C 번호와 이유를 적어 설계 문서와의 추적이 쉽다. 단 설계 문서(이전 인텐트 기록)가 저장소 안 `aidlc/`에 있어, 코드만 보는 사람은 번호의 뜻을 바로 알 수 없다.

## 기술 부채와 이번 인텐트 관련 신호

| 신호 | 위치 | 영향 |
|---|---|---|
| 차트 부품 미사용, 직접 막대·SVG만 | `u5-cost/ShareBars.tsx`, `u8-reports-analytics/QualityTab.tsx`, `u4-decisions-time/graph/DecisionGraph.tsx` | 도넛·추이·히트맵은 새로 만들거나 첫 도입이다 |
| 색 하드코딩 47곳, 테마 맵은 U5에만 | `top-bar.css`, `u2.css`, `u7.css`, `DecisionGraph.tsx`, `QualityTab.tsx`, `u5-cost/format.ts` | 의미 색·다크 모드 일관성 작업이 여러 파일에 걸친다 |
| 날짜 형식이 단위마다 다름 | `u1/format.ts`(ko-KR 고정), `u4/format.ts`(브라우저 기본), `u2/store.ts`(en-GB/ko-KR), `u6/format.ts`(en-US/ko-KR), `u8/format.ts`(en-CA) | 앱 언어를 따르는 공통 형식으로 모을 필요 |
| 파비콘 없음 → `/favicon.ico` 404 | `src/web/index.html`, `http/app.ts` `isUiRoute`, `tests/u1-walking-skeleton/server/http.test.ts:112` | 첫 화면 콘솔 오류의 유력한 원인(추정). 고치면 이 시험의 기대값도 바뀔 수 있다 |
| 문서 제목 고정 | `index.html` | 라우트별 제목 없음 |
| 앱 이름 중복 | `ShellLayout.tsx`(상단 제목 + `SideNavigation` 머리) | |
| 인텐트 이름 링크 → 탐색 화면 | `u1/IntentList.tsx` `intentHref`, `u3/IntentTable.tsx` | 상세로 바꾸면 U1·U3 시험(`intent-list-name-link`, `u3-intent-name-link`)과 e2e 기대가 바뀐다 |
| 완료 인텐트 현재 단계 "—", 진행률 없음 | `record-reader/state.ts` `CURRENT_MARKS`, `IntentSummary` | 진행률은 `stageChecklist`(서버에 있음)를 요약 모양에 더해야 한다 |
| 피드 기본 "전체" | `u4/feed/DecisionFeed.tsx:156` | |
| 그래프 점 겹침을 오른쪽으로 밀기 | `u4/graph/layout.ts` `POINT_GAP` | 점이 많으면 시각과 위치가 어긋난다 |
| 타임라인이 목록형 | `u4/timeline/StageTimeline.tsx` | 간트로 바꾸면 U7 장면 4 강조 대상(`u4-timeline`)과 e2e를 함께 확인 |
| 인텐트 상세 세로 6자리 | `u4/IntentDetailPage.tsx` | 탭으로 바꾸면 U7 장면 3·4·6의 강조 선택자(그래프 첫 승인 점, 타임라인, 산출물)가 보이지 않는 탭 안에 있을 수 있다 |
| 로딩 글자뿐 | 단위별 `loading` 문구 | 스켈레톤 없음 |
| 필터 늘 펼침 | `u3/IntentListPage.tsx`, `u4/DecisionSearchPage.tsx` | |
| 접근성 기준 표현 차이 | e2e 8개 모두 serious·critical만 거름 | "axe 0건"이 모든 등급이면 기준이 더 엄격해진다 |
| 샘플 데이터에 단계 산출물 없음 | `demo/workspaces/**` | 추적 뷰 시연·시험용 샘플 파일이 필요 |
| 시계열 집계 API 없음 | U4 `Totals`, U5 `CostSummary`, U8 `PeriodSummary` | 히어로 스파크라인·비용 추이·히트맵·자동화율은 서버 계산 추가가 필요 |
| 큰 파일 | `u6-governance/index.ts` 653줄, `PeoplePage.tsx` 550줄, `directory/build.ts` 492줄, `ledger/summary.ts` 482줄, `DecisionGraph.tsx` 463줄 | 그래프 개선 시 `DecisionGraph.tsx`를 나눌 만하다 |

## 보안 관련 관찰

- 바인딩 상수, Host/Origin 검사, CSP(`script-src 'self'`), `nosniff`, `no-referrer`가 http-boundary 한 곳에 있다.
- 기록 원문은 React 글자/SVG `<text>`로만 그린다. 마크다운은 원문 HTML을 글자로, 링크는 http(s)만 새 창(`noopener noreferrer`), 이미지는 불러오지 않는다.
- 하드코딩된 비밀 값은 보지 못했다. 토큰은 환경 변수 이름만 저장하고, 저장 내용에 토큰 값이 있으면 거부한다.
- 인증·권한 우회 코드는 없다(인증 자체가 없는 로컬 앱이고, 경계는 127.0.0.1 + Host/Origin).
