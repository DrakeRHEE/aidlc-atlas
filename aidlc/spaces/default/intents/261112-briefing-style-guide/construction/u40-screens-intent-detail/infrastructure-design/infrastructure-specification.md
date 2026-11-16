# 인프라 명세 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-design/{performance,security}-design.md`, `logical-components.md`(검토 반영판, Q1 A), `inception/domain-design/components.md`(app-shell, web 화면 단위), `construction/u40-screens-intent-detail/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C59에 자리 `intent.detail.leverage` 변경 메모), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음).

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음 |
| 서버·API | Fastify 경로들 | 없음(화면만 바꿈, C15·C29·C40 응답 그대로) |
| 앱 데이터 폴더 | 지금 위치 | 없음 |
| 브라우저 저장소 | 지금 키들 | 없음(새 키 없음) |
| 화면 자리 | `SLOT_OWNERS` | `intent.detail.leverage`(U10) 하나가 더해진다 |
| 클라우드 자원 | 없음 | 없음 |
| 새 실행 의존 | — | 없음 |

## 2. 웹 묶음에 주는 영향

- **진입**: 간트 몸통이 빠지고(Q1 A), 단계 띠·KPI 칸 상태·새 문구가 더해진다. U40 순변화 목표는 +500B 이하이고(U39 뒤 기준 Node 22·24 707,177B, 한도 709,610B), 기대는 −2,000B 안팎이다. 판정은 Node 22·24 숫자다.
- **새 지연 청크 `gantt`**: `src/web/u4-decisions-time/timeline/` 안에서 `GanttTimeline.tsx`를 뺀 모듈과 `gantt.css`다. 경로 한도는 16,384B gzip이다. `vite.config.ts`(청크 규칙)와 `scripts/check-bundle.mjs`(`CHART_CHUNKS`)에 손으로 더한다.
- **바뀌는 지연 청크**: `decision-graph`(눈금·라벨 줄 눈금·`TableViewToggle`·`axis-ticks.ts`, 30,720B), `value-insights`(지렛대 칸과 규모 줄, 30,720B).
- 서버 코드는 바뀌지 않는다.

## 3. 설정과 모드

- 새 환경 변수·앱 설정 항목이 없다.
- e2e는 지금 두 서버(4781 샘플, 4782 가짜 브리핑)를 그대로 쓴다. 칸 상태와 늦은 응답은 `page.route`로 그 페이지 안에서만 만든다. 언어·테마는 U39 명세처럼 `GET /settings`를 가짜 응답하고 `PUT /settings`를 가로채 그대로 돌려준다. 서버 설정은 그대로다.
- 간트 불러오는 중 상태는 청크 파일 요청(`**/assets/gantt-*.js`)을 `page.route`로 잠시 붙잡아 만든다. 그 뒤 원래대로 넘긴다.

## 4. 되돌리기

- `git revert <u40 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다. 이 방법은 다음 단위(U41 등)가 U40의 MetricCard `numberSize`·`secondaryLines`, `phase-progress.ts`, `u4.retry` 키를 쓰기 전까지만 맞다. 그 뒤에는 U40 직전 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다. 직전 태그 `v0.4.0`으로 가는 것은 이번 인텐트에서 이미 끝낸 단위(U30~U33, U37~U39, U46)를 모두 버리는 마지막 수단이다(팀 Deployment의 일반 규칙).
- 저장소·데이터 형식·실행 의존이 그대로라 `npm ci`를 다시 돌릴 필요가 없다. 되돌려도 남는 파일이 없다.

## 5. 비용

클라우드 비용이 없다. 바깥 호출이 없다.
