# 보안 설계 — U8 보고와 분석

> 입력: `nfr-requirements/security-requirements.md`(NFR2.41~NFR2.45, NFR4.6, NFR5.10), U1 `nfr-design/security-design.md`(NFR2.5: 허용 완화 셋), `src/server/http/app.ts`(지금 CSP), `functional-design/rules.md`(BR61.3, BR63, BR68.1, BR68.3).

| 요구 | 설계 |
|---|---|
| NFR2.41 입력 검사 | Fastify querystring 스키마(`additionalProperties: false`): `from`·`to` pattern `^\d{4}-\d{2}-\d{2}$`, `timeZone` maxLength 64, IANA 이름에 쓰이는 글자만(영문·숫자·밑줄·더하기·빼기·빗금). 스키마 통과 뒤 `calc/period.ts`가 실제 날짜, 범위(2000-01-01~2100-12-31), from ≤ to, 둘 다 있거나 없음, 서버 시간대와 같음을 검사. kind는 경로 매개변수 enum. 오류는 U1 `errorBody(400, INVALID_INPUT, { field })` — 받은 값은 넣지 않음. 기간 없는 분석에 from·to가 오면 400(field from) |
| NFR2.42 CSV | `export/csv.ts`: 칸마다 ① 시작 글자가 `=`, `+`, `-`, `@`, 탭, CR, LF이면 앞에 `'` ② 쉼표·큰따옴표·CR·LF가 있으면 큰따옴표로 감싸고 안의 큰따옴표는 둘로. 숫자 칸도 글자로 바꾼 뒤 같은 함수를 지남(음수가 없으므로 영향 없음 — 속성 시험) |
| NFR2.43 Markdown | `export/escape.ts` `escapeMarkdownText(s)`: ① 역슬래시를 둘로 ② 정규식 한 번으로 구문 글자 집합 앞에 역슬래시 ③ CR·LF 묶음을 공백 하나로. 기록에서 온 값(조직 이름)에만 쓰고 앱이 만든 값(날짜, 시간대, 숫자, 문구)은 그대로. 시험은 결과를 U4가 쓰는 마크다운 처리기(`react-markdown` + GFM, 이미 의존)로 그려 a·img·HTML 요소 0, 표 칸 수 그대로 |
| NFR2.44 응답 | 응답 모양은 `src/shared/contracts/reports.ts`의 필드 순서 상수로 고정, 사람 관련 필드 없음. 라우트는 GET만 |
| NFR2.45 CSP | `app.ts` `CONTENT_SECURITY_POLICY`에 `"img-src 'self' data:"` 한 줄 더하고 주석에 이유(U8 PDF·PNG: html-to-image가 `data:image/svg+xml` 그림을 Image로 불러 캔버스에 그림, NFR2.45). `connect-src`·`script-src`·`style-src`는 그대로. `render.ts`: `toCanvas(node, { skipFonts: true, pixelRatio: 2, backgroundColor: 흰색 })`, PNG Blob은 `canvas.toBlob`, PDF는 `jsPDF.addImage(canvas, 'PNG', …)` 뒤 `output('blob')` — 우리 코드는 어디서도 `fetch`를 쓰지 않음. html-to-image가 그림·배경 그림을 스스로 읽을 수는 있으나 보고 영역은 외부·`data:` 그림 없이 CSS와 인라인 SVG만 쓴다는 전제를 두고(같은 출처라면 `default-src 'self'`로 통과), e2e가 내보내기 중 앱 밖 요청 0을 확인. 내려받기는 `URL.createObjectURL(blob)` + `<a download>` 클릭 + `revokeObjectURL`. 시험: 서버 시험이 헤더에 `img-src 'self' data:`가 있고 `script-src 'self'`이며 `connect-src`가 없음을 단언, e2e(`serve` 빌드)가 PDF·PNG 내려받기 동안 `securitypolicyviolation` 0·앱 밖 요청 0. 위반 감시 `watchCsp`는 지금 `tests/e2e/u4-decisions-time/decisions.spec.ts` 안의 함수라, 공용 `tests/e2e/helpers/csp.ts`로 옮기고 U4 spec이 그것을 가져오게 한다(U4 시험 변경, 확인 수 그대로). `app.ts` CSP 주석("이미지 완화는 필요 없어 끔")과 `vite.config.ts`의 `assetsInlineLimit: 0` 주석을 "U8 내보내기만을 위한 `img-src data:` 예외"로 고친다 |
| NFR4.6 샘플 | 새 샘플 파일은 U1 `demo-data.test.ts` 검사 범위(demo/ 전체) 안. 사람 이름은 기존 지어낸 이름만 씀 |
| NFR5.10 쓰기 없음 | `eslint.config.js`: `src/server/u8-reports-analytics/**` 블록 — 쓰기 fs, `child_process`, `node:net`·`http(s)`, 전역 fetch, 런타임 RegExp 생성 금지, U3·U4·U5·U6·U7은 입구 파일만(U5~U7 제한을 다시 적음). 앞 단위 블록과 U8 밖 `src/web/**`에 `u8Whole` 금지. `html-to-image`·`jspdf`는 `src/**`에서 금지하고 `src/web/u8-reports-analytics/export/render.ts`만 풂 |

## Assumptions & Open Questions

None.
