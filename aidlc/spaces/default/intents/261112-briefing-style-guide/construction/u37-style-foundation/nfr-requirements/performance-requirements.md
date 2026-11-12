# 성능·묶음 요구 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/functional-design/functional-spec.md`(9절 진입 묶음 추정, 3절 값 옮기기), `inception/requirements-analysis/requirements.md`(NFR1, NFR8), `inception/delivery-planning/delivery-planning-questions.md`(Q2 A — 넘으면 그 단위 안에서 지연 분리), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 확정 팀 관행(Testing Posture — 진입 몫은 CI 숫자, 로컬 Node 26 + 약 600B, 여유 1,000B 미만이면 Node 22로 다시 잼), U30 뒤 CI 실측(실행 43237732189: 진입 708,993B, 한도 709,610B, 여유 617B).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.371 | 기존 화면 시간 한도가 그대로다. 대시보드 첫 표시 3초, 화면 이동 1초, perf 프로젝트 6파일이다. 이 단위는 CSS 값 교체와 아이콘 교체뿐이라 그리는 일의 양이 늘지 않는다. CSS 변수는 브라우저가 계산하고 JS 실행을 더하지 않는다. | perf 프로젝트 6파일과 기존 시간 시험이 한도를 바꾸지 않고 녹색 |
| NFR1.372 | 정적 스타일 시험 한 파일의 실행 시간은 로컬에서 5초 이하다. `src/web`·`src/shared`의 소스 약 500파일을 한 번씩만 읽고, 시간 시험이 아니므로 perf 프로젝트에 넣지 않는다. | 단위 한정 실행에서 시험 시간 기록(코드 요약) |
| NFR8.371 | 진입 묶음은 CI(Node 22·24) 숫자로 709,610B 이하다. **이 단위의 몫은 지금 여유 617B 전부다.** 뒤 단위(U38 이후)가 쓸 몫을 남기려고 목표는 +400B 이하로 둔다(이것은 목표이고 한도는 709,610B 하나). 기능 설계 추정은 +450~600B다. 그래서 목표를 넘을 가능성이 크고, 그때는 아래 NFR8.372 대응을 이 단위 안에서 한다. | 코드를 고치기 전과 후에 `npm run build`, `node scripts/check-bundle.mjs`, `npx -y node@22 scripts/check-bundle.mjs`. 전/후 바이트와 여유를 코드 요약에 적는다 |
| NFR8.372 | 진입이 +400B를 넘거나 709,610B를 넘으면, 한도를 바꾸지 않고 이 순서로 줄인다. (1) 두 모드에서 같은 값의 다크 덮어쓰기를 지운다(이미 설계에 있음). (2) 의사결정 그래프 부품(u4 graph 폴더 9파일, 원본 gzip 약 20.9KB)을 U30 `LazyPlace`로 지연 청크(이름 `decision-graph`)로 뺀다. 그 청크는 check-bundle에 "청크 하나, dynamicImports로만" 조건으로 더한다. 불러오는 중·실패 문구는 기존 지연 자리 규칙(U30 LazyPlace)을 따르고, 그래프의 키보드 동작·접근성 이름·data-testid는 그대로다. (3) 그래도 넘으면 멈추고 잰 숫자를 가지고 요청자에게 묻는다. | 같은 측정. (2)를 하면 그래프 e2e(`tests/e2e/u4-decisions-time`)와 화면 시험이 단언 수를 줄이지 않고 녹색 |
| NFR8.373 | `tokens.ts`(토큰 표)와 `theme-values.ts`(색 표)는 진입에 들어가지 않는다. `checkEntryTexts`의 금지 문자열에 토큰 표의 표지 글자 하나를 더한다(지금 1개 → 2개). | check-bundle "entry texts … 0 found", 금지 문자열 시험 기대값 1 → 2(단언 수 유지) |
| NFR8.374 | 지연 청크 경로 한도는 그대로다(cost-charts 153,600B, report-charts 10,905B 등). 색·간격 교체로 청크가 조금 바뀌어도 한도를 넘지 않는다. | check-bundle 청크 경로 줄 |

## 메모

- 측정은 Node 22로 한다. 로컬 Node 26 숫자에 약 600B를 더한 값은 근삿값이고, 판정은 CI 숫자로 한다(팀 관행).
- 그래프 지연 분리(NFR8.372 (2))는 진입을 크게 줄인다(그래프 원본 gzip 약 20.9KB, 진입 안 크기는 그보다 작음). 그 대신 의사결정 탭을 처음 열 때 청크를 한 번 받는다. 받는 동안 기존 지연 자리 문구가 보인다. 이 대응은 전달 계획 Q2 A가 이미 허락한 방법이다.
