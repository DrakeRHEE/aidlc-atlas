# 보안 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`security-requirements.md(NFR2.29~NFR2.31, NFR5.7), `logical-components.md`, U1~U4 `security-design.md`(그대로 유효).

| 요구 | 설계 |
|---|---|
| NFR2.29 입력 검사 | Fastify JSON 스키마(querystring): `level` enum, `key` maxLength 4096, `from`·`to` pattern `^\d{4}-\d{2}-\d{2}$` + 실제 날짜 확인(라우트 안, U3 방식), `page` integer 1~10000, `keys` maxLength 8000. 키 개수(≤50)·빈 조각은 라우트에서 나눈 뒤 확인. 스키마 오류는 U3 공통 변환으로 `400 INVALID_INPUT` + `details.fields[{ field, reason }]`만(받은 값 없음). 없는 key는 `404 NOT_FOUND`, 본문에 key 없음. 두 라우트의 querystring 스키마는 `additionalProperties: false`이고 Fastify 기본 Ajv 옵션 `removeAdditional`로 모르는 query 이름이 버려진다(U3 `routes.ts`와 같음). 시험: 모르는 query 이름이 있어도 200 |
| NFR2.30 이름 주입 | 모든 이름은 JSX 글자 자식. 막대 너비는 `style={{ inlineSize: `${percent}%` }}`처럼 숫자로만(U1 CSP에는 `style-src`가 없어 `default-src 'self'`가 적용되지만, React의 `style` 속성은 CSSOM으로 설정되므로 막히지 않는다 — 기존 `DecisionGraph.tsx`와 같음). 주소는 `paths.ts`의 `costPath({ orgKey, projectKey, spaceKey, from, to })`가 `URLSearchParams`로 만들고, 인텐트 이동은 U3 `paths.ts`의 인텐트 주소 함수와 같은 `encodeURIComponent`. 404·400 화면 문구는 고정 글자 |
| NFR2.31 로그 | U5 로그 줄은 `{ event: 'cost-built' | 'cost-slow', intents, stageCosts, brokenCostFields, nonMonotonicCostStages, ms }`만. 요청 로그는 U3가 바꾼 `route` 틀(query 없음) 그대로 |
| NFR5.7 조회 전용 | 묶음은 `Snapshot` 객체만 받는 순수 함수. ESLint `no-restricted-imports`(파일·네트워크 모듈 목록)와 `no-restricted-globals`(fetch, XMLHttpRequest, WebSocket)를 `src/server/u5-cost/**`에 건다. 라우트는 `app.get`만 |

## Assumptions & Open Questions

None.
