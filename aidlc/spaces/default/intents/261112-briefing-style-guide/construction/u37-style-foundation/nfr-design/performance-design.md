# 성능·묶음 설계 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-requirements/performance-requirements.md`(NFR1.371·1.372, NFR8.371~8.374)와 그 검토 `reviews/review-01.md`(Major: 그래프 지연 분리를 확정 작업으로), `tech-stack-decisions.md`, `construction/u37-style-foundation/functional-design/functional-spec.md` 9절, `inception/contract-design/contract-summary.md`, 지금 코드(`src/web/u4-decisions-time/register.ts`, `vite.config.ts` 청크 그룹, `scripts/check-bundle.mjs` 청크 경로 목록), U30 `LazyPlace`(`src/web/app-shell/LazyPlace.tsx`), 전달 계획 Q2 A.

## 1. 결정: 의사결정 그래프를 지연 청크로 뺀다 (확정 작업)

**까닭.**
- 기능 설계 추정은 진입 +450~600B다. 이 값이 이 단위 목표 +400B를 이미 넘고, 여유 617B에 닿는다(NFR 검토 Major).
- 뒤 단위(U38 공통 부품, U39 상단 표시줄·대시보드)도 진입을 건드린다. 그래서 여유를 이 단위에서 만들어 둔다.
- 전달 계획 Q2 A("넘으면 그 단위 안에서 지연 분리")가 허락한 방법이다. 한도는 바꾸지 않는다.

**무엇을 뺄지.**
- `src/web/u4-decisions-time/graph/` 폴더의 그래프 부품을 뺀다. 원본 9파일이고, 원본 gzip은 약 20.9KB다.
- 이 폴더를 밖에서 가져오는 곳은 `register.ts` 하나뿐이다(`'intent.detail.graph': DecisionGraph`).
- `DecisionGraph`는 props가 없고 `useDetail()` 문맥만 읽는다.
- 그래서 자리 파일 하나로 감쌀 수 있다(NFR 검토 확인).

| 부분 | 설계 |
|---|---|
| 자리 파일 | `u4-decisions-time/graph/LazyDecisionGraph.tsx`(새 파일, 진입). U30 `LazyPlace`에 아래를 넘긴다. <br>• `load = () => import('./DecisionGraph.tsx').then((m) => ({ default: m.DecisionGraph }))`. 이것이 이름 있는 내보내기를 감싸는 default 래퍼다. `import()` 경로는 이 자리 파일에 둔다(U30 규칙). <br>• 문구 `u4.loading`·`u4.slotFailed`(이미 있음)와 새 `u4.graph.retry`(ko "다시 시도", en "Retry") <br>• data-testid `u4-graph-loading`·`u4-graph-failed` <br>• 로그 이름 `u4-graph-failed` |
| 등록 | `register.ts`의 `'intent.detail.graph'`가 `LazyDecisionGraph`를 가리킨다. 다른 자리는 그대로다 |
| 청크 그룹 | `vite.config.ts`에 `decision-graph`(priority −2, `includeDependenciesRecursively: false`)를 둔다. test는 `u4-decisions-time/graph/` 아래 `LazyDecisionGraph.tsx`를 뺀 파일이다. 지금 `explorer-panel`과 같은 방식이다. 진입이 함께 쓰는 모듈(셸 문맥·visual-kit·time-rules)은 진입에 남는다 |
| check-bundle | `decision-graph`를 청크 경로 목록에 더한다. 조건은 "청크 하나, dynamicImports로만 닿음"이다. 경로 한도의 시작값은 30,720B(explorer-panel과 같음)이고, 실측 뒤 코드 요약에 적는다. 한도를 정하는 상수와 그 시험을 함께 더한다 |
| 그래프 CSS | 그래프 전용 규칙(`u4-minimap-*`, `u4-graph-*`)이 `u4.css`에 있으면, 그 부분을 `graph/graph.css`로 옮겨 청크와 함께 싣는다. 간트·목록 규칙은 `u4.css`(진입)에 남는다 |

**실패와 불러오는 중 (NFR6 — NFR 요구의 N/A를 고침).**
- 청크를 받지 못하거나 그리다 실패하면, 그래프 자리에만 "불러오지 못함" + [다시 시도]가 보인다(U30 LazyPlace 규칙).
- 피드(`intent.detail.feed`)와 탭의 나머지는 그대로 보인다.
- [다시 시도]는 새 `lazy()`로 청크를 다시 받는다.
- 콘솔에는 `u4-graph-failed`와 오류 이름만 남긴다.

**문구 (NFR4 — NFR 요구의 "새 문구 없음"을 고침).** 새 문구는 `u4.graph.retry` ko·en 한 쌍이다. 불러오는 중·실패 문구는 기존 u4 문구를 다시 쓴다.

**시험 (NFR5).**
- 그래프를 직접 그리는 단위 시험은 그대로다.
- 등록된 자리를 거쳐 그래프를 그리는 시험(인텐트 상세 화면)과 e2e(`tests/e2e/u4-decisions-time`)는 청크가 뜰 때까지 기다리는 비동기 찾기(`findBy…`, `toBeVisible` 대기)로 바뀐다. 이것은 기대값만 바꾸는 일이고, 단언 수는 줄이지 않는다.
- 새 시험이 생긴다.
  - 자리 파일 시험: 불러오는 중, 실패와 다시 시도, 성공 뒤 그래프 testid
  - check-bundle 청크 조건 시험

## 2. 측정 절차 (NFR8.371·8.372)

1. 코드를 고치기 전, 바뀌지 않은 트리에서 `npm run build`를 하고 `node scripts/check-bundle.mjs`와 `npx -y node@22 scripts/check-bundle.mjs`를 돌린다. 이것이 "전" 숫자다(U30 뒤 CI 708,993B와 같은지 확인).
2. 그래프 지연 분리만 먼저 한다. 같은 측정을 하고 줄어든 양을 적는다.
3. 토큰·색·값 교체를 한다. 같은 측정으로 "후" 숫자를 얻는다.
4. 코드 요약에 다음을 적는다.
   - 1~3단계의 진입 바이트(로컬·Node 22)와 여유
   - `decision-graph` 경로 바이트
   - 다른 청크 경로 바이트 전/후
5. 판정한다. Node 22 진입이 708,993B + 400B = 709,393B 이하면 목표 안이다. 709,610B를 넘으면 멈추고 요청자에게 묻는다. 그래프 분리 뒤라 넘을 가능성은 낮다고 보지만 숫자로 확인한다.

## 3. 금지 문자열 (NFR8.373, NFR 검토 Minor)

- 지금 `checkEntryTexts`는 진입이 먼저 불러오는 JS와 CSS를 모두 본다(`scripts/check-bundle.mjs` 357행). 그래서 CSS 변수 이름(`--atlas-…`)은 표지로 쓸 수 없다. `tokens.css`가 진입에 있기 때문이다.
- 표지 글자는 `'atlas-token-table-v1'`로 정한다. `tokens.ts`는 `export const TOKEN_TABLE_ID = 'atlas-token-table-v1'`를 갖는다.
- `ENTRY_FORBIDDEN_TEXTS`에 `{ what: 'spacing and type token table (tokens.ts)', text: 'atlas-token-table-v1' }`를 더한다.
- 시험이 확인하는 것은 둘이다.
  - 그 표지가 `tokens.ts` 소스에 정확히 한 번 있다.
  - 진입 파일(JS·CSS)에는 없다(check-bundle 실행).
- 금지 문자열 수는 1에서 2가 된다. 기대값만 바꾸고 단언 수는 유지한다.

## 4. 실행 시간

- CSS 변수는 브라우저가 스타일 계산 때 푼다. JS 실행이 늘지 않으므로 대시보드 3초·화면 이동 1초 한도와 perf 프로젝트 6파일에 영향이 없다(NFR1.371).
- 정적 스타일 시험이 읽는 파일은 `src/web`·`src/shared`의 `.ts`·`.tsx`·`.css` **264개**다(NFR 검토 실측. "약 500개"는 고침). 파일마다 한 번 읽고 정규식으로 훑으므로 5초 이하다(NFR1.372). 시간 시험이 아니므로 server 프로젝트에 둔다.
- 그래프를 지연으로 빼면 의사결정 탭을 처음 열 때 청크를 한 번 받는다. 로컬 앱(127.0.0.1)이라 받는 시간은 짧고, 그동안 불러오는 중 문구가 보인다. 화면 이동 1초 한도는 탭 전환이 아니라 경로 이동에 대한 것이고 그대로다.
