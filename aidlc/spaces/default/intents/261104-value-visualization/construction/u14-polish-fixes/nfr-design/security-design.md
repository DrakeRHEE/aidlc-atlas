# 보안·신뢰성 설계 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-requirements/{security-requirements.md(NFR2.51~2.55, NFR4.51, NFR5.51, NFR6.51·6.52, NFR7.51·7.52, NFR8.51, NFR11.51), tech-stack-decisions.md(NFR3.51·3.52, NFR11.52)}`, `construction/u14-polish-fixes/functional-design/{rules.md, frontend-components.md}`, `inception/contract-design/contract-summary.md`(C25, C29), 지금 코드 `src/server/http/app.ts`(CSP, 정적 파일, notFound), `src/server/u5-cost/routes.ts`(`splitKeys`, querystring 스키마 + attachValidation), `src/server/u3-hierarchy-people/routes.ts`, `eslint.config.js`(서버 단위 블록, 웹 블록, `react/no-danger`).

## 1. 진행률 경로 입력 (NFR2.51, NFR2.52, NFR2.55)

- querystring 스키마: `{ keys: { type: string, minLength: 1, maxLength: 8000 } }`, `additionalProperties: false`(모르는 쿼리 400 — U3 지난 경로 방식). 나누기는 U5 `splitKeys`와 같은 규칙의 U3 함수(`splitProgressKeys`): 50개 초과·빈 조각·key 길이 초과 → 400 `INVALID_INPUT`, details.fields `['keys']`만. 시험 벡터: `a,,b`, `a,`, `,`, 51개, 8,001자.
- 응답: `{ data: [{ intentKey, completed, doneStages, totalStages }], meta }`, `reply.header('cache-control', 'no-store')`. 모르는 key는 빠짐.
- 로그: 지난 http 경계 줄만. 경로 처리기는 key를 로그에 쓰지 않는다.

## 2. 파비콘 (NFR2.54)

- `src/web/favicon.svg`(지어낸 단순 도형, `<script>`·`on*=`·`<foreignObject>`·외부 `href` 없음). `index.html`에 `<link rel="icon" type="image/svg+xml" href="./favicon.svg">` — Vite가 `assets/favicon-<hash>.svg`로 내보내 지난 정적 파일 1년 불변 캐시와 맞는다. CSP `img-src 'self' data:` 그대로.
- 시험: SVG 글자 검사 단위 시험, 빌드된 `dist/web/index.html`에 해시 이름 icon 링크(묶음 검사 시험 옆), 끝-끝 파비콘 응답 200.

## 3. 화면 글자 (NFR2.53)

- 문서 제목은 `document.title = string`(HTML 해석 없음). 아바타·배지·경로 링크·진행률은 React 글자. `dangerouslySetInnerHTML` 없음(ESLint `react/no-danger` 그대로). 경로 링크는 지난 `scopeHref`(주소 인코딩).
- 시험: 인텐트·사람 이름에 마크업 글자 벡터(`<b>x</b>`, `"><img>`)를 넣고 제목·아바타·링크 글자가 그대로임.

## 4. 조회 전용·경계 (NFR5.51, NFR11.51, NFR11.52)

- 새 서버 코드는 `src/server/u3-hierarchy-people/` 안 — 지난 U3 서버 블록(쓰기 fs·네트워크 금지) 그대로. `directory/progress.ts`는 record-reader가 이미 해석한 `stageChecklist`의 mark·mode만 읽는다.
- 설정 메뉴는 지난 `save({ language | theme })`와 다시 읽기 요청만 부른다.
- `src/web/app-shell/title.ts`·`src/web/u3-hierarchy-people/list-model.ts`는 node 시험 프로젝트에서 돌므로 React·DOM을 가져오지 않는다 — `eslint.config.js`에 두 파일 경로의 `no-restricted-imports` 블록을 더한다. flat config는 나중 블록이 목록을 통째로 바꾸므로 새 블록에 지난 `WEB_RESTRICTED_PATHS`·`WEB_RESTRICTED_PATTERNS`를 그대로 펼쳐 넣고 react, react-dom, `@cloudscape-design/*`만 더한다. 경계 린트 시험에 "title.ts에서 react 가져오기 → 오류"와 "지난 웹 금지 하나 → 여전히 오류" 두 줄을 둔다.

## 5. 신뢰성·호환 (NFR6.51, NFR6.52, NFR7.51, NFR7.52)

- 진행률 실패·빠진 key → "✓ 완료"만, 앱 알림 없음. 늦은 응답은 key 집합 비교로 버림. C29 completed 참일 때만 숫자.
- 문서 제목: 라우트가 바뀌면 이름을 지움, 404·모르는 경로는 화면 이름 또는 "AIDLC Atlas".
- 등록의 `topBarOrder`·`titleKey`는 선택 필드, 없으면 기본값(칸 50, 제목은 메뉴 글자 또는 앱 이름) — 지난 등록은 그대로 동작.
- 시연 장면 선택자·`top-bar-data-mode`·`u7-demo-start` 글자 그대로. 설정 메뉴 항목 id = 지난 testid(Cloudscape가 항목 `li`의 data-testid로 냄).

## 6. 시험 데이터 (NFR4.51)

규모 시험 데이터는 메모리에서 만든 지어낸 값, 저장소에 파일을 쓰지 않는다. 샘플 데이터는 바꾸지 않는다.
