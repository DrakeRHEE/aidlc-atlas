# 보안 설계 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-requirements/security-requirements.md`(NFR2.371~2.374)와 그 검토, `tech-stack-decisions.md`(NFR3.373 상단 표시줄 대비), `construction/u37-style-foundation/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, 지금 코드(서버 CSP 헤더, `tests/e2e/helpers/csp.ts`, `eslint.config.js`의 `react/no-danger`).
>
> 새 입력 경계, 새 네트워크 호출, 새 저장소가 없다. 이 문서는 지금의 보호가 그대로 남는 방법과 그 확인을 정한다.

## 1. 통제 목록

| 통제 | 요구 | 설계 | 확인 |
|---|---|---|---|
| SC-1 CSP 그대로 | NFR2.371 | CSP 헤더 문자열은 고치지 않는다. 새 CSS(`tokens.css`)와 새 지연 청크(`decision-graph`)는 같은 출처의 빌드 파일이고, 지금 `script-src 'self'`·`style-src` 규칙 안에서 불러온다. 인라인 `<style>`이나 `<script>`를 더하지 않는다. React `style` 속성은 CSSOM으로 쓰이므로 CSP의 인라인 스타일 규칙에 걸리지 않는다. 지금과 같다 | CSP 헤더 단위 시험(값 그대로), e2e CSP 위반 0건(`csp.ts` 쓰는 명세) |
| SC-2 정적 시험은 읽기만 | NFR2.372 | 판정 함수(`style-rules.ts`)는 순수 함수이고 입력 글자만 받는다. 저장소 훑기는 시험 파일이 하고, `node:fs`의 `readdirSync`·`readFileSync`와 `node:path`만 쓴다. 쓰기·프로세스·네트워크는 없다 | 시험 파일·판정 파일의 가져오기 목록 확인(U30 helper-imports 방식의 정적 시험 한 개) |
| SC-3 글자 자식만 | NFR2.373 | 메시지에서 ▶·⚠ 기호를 빼도, 화면은 지금처럼 `t(key)`의 글자를 React 글자 자식으로 그린다. 아이콘은 Cloudscape `Icon`·`iconName`만 쓰고 SVG 글자를 직접 넣지 않는다 | `react/no-danger` 린트, 바뀐 메시지 키 ko·en 쌍 시험 |
| SC-4 데이터 그대로 | NFR2.374 | `demo/` 아래 파일을 바꾸지 않는다. 색 실측 도구(`test-results/u37-palette/`)는 git이 무시하는 폴더에만 있고, 바깥으로 아무것도 보내지 않는다 | source-manifest에 `demo/` 없음 |
| SC-5 데이터 모드 표시가 읽힘 | 보안 요구 위협 메모 | 상단 표시줄 글자(`--atlas-shell-text` `#ffffff`)와 배경(`--atlas-shell-bg` `#0f141a`)의 대비가 4.5:1 이상이다. 데이터 모드 칩과 경고 글자(`--atlas-shell-warn-text` `#ffd180`)도 배경과 4.5:1 이상이다. 값을 옮겨도 샘플·실제 표시를 잘못 읽지 않게 한다 | 대비 시험(글자 4.5:1, 변수 값 기준) |
| SC-6 지연 청크 실패는 자리 안에 | NFR6(성능 설계 1절) | 그래프 청크 실패는 그래프 자리 안의 문구와 [다시 시도]로만 보인다. 셸 알림·다른 자리로 번지지 않는다. 로그에는 이름과 오류 이름만 남긴다(U30 SC-4와 같음) | 자리 파일 시험(실패 → 문구·버튼, 콘솔 인자 `['u4-graph-failed', 이름]`) |

## 2. 위협과 대응

| 위협 | 결과 | 대응 |
|---|---|---|
| T1 색을 변수로 옮기다 상단 표시줄 글자·배경이 같은 값이 됨 | 샘플·실제 데이터 모드 표시가 안 보여, 실제 사내 데이터를 샘플로 착각 | SC-5 대비 시험이 변수 값으로 고정 |
| T2 정적 시험이 저장소를 고침(예: 자동 수정) | 사람이 모르는 변경 | SC-2. 판정만 하고 고치지 않는다. 실패는 목록으로만 알린다 |
| T3 지연 청크 경로가 다른 출처를 가리킴 | CSP 위반, 외부 코드 실행 | `import()` 경로는 상대 경로 고정 글자이고, Vite가 같은 출처 파일로 만든다. check-bundle이 청크가 하나이고 dynamicImports로만 닿는지 확인한다 |
| T4 메시지 글자에 마크업이 섞임 | XSS | SC-3. 글자 자식만 쓰고, 메시지 쌍 시험이 그대로다 |
