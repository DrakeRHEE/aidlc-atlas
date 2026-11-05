# 보안 설계 — U10 공통 시각 부품

> 입력: `construction/u10-visual-kit/nfr-requirements/{security-requirements.md, tech-stack-decisions.md}`(NFR2.1~NFR2.3, NFR4.1, NFR5.1, NFR6.1, NFR11.1), `construction/u10-visual-kit/functional-design/rules.md`(BR80.5, BR83.2), `src/server/http/app.ts`(CSP 머리: `style-src` 없음 → `default-src 'self'`), `vite.config.ts`(`assetsInlineLimit: 0`), `eslint.config.js`(단위 경계 규칙).
>
> U10은 인증·인가·암호화·입력 검사 경계를 갖지 않는다(서버 경로·저장·네트워크 없음). 그래서 설계는 "기존 경계를 그대로 두는 장치"뿐이다.

## 1. 보안 머리와 정적 자원 (NFR2.1)

| 설계 | 내용 |
|---|---|
| 색 CSS 전달 | `src/web/app-shell/visual/semantic-colors.css`를 `src/web/main.tsx`에서 `import`한다(기존 `@cloudscape-design/global-styles/index.css` import 바로 뒤). Vite가 진입 CSS 파일(`/assets/index-<hash>.css`) 하나로 내보내고 `index.html`이 `<link rel="stylesheet">`로 읽는다 — 같은 출처, `default-src 'self'` 안 |
| 금지 | (1) 마크업 문자열이나 `setAttribute('style', …)`로 만든 style 속성은 지금 CSP(`style-src`·`style-src-attr` 없음 → `default-src 'self'`)에 막힌다 — 쓰지 않는다. (2) React `style` prop은 CSSOM(`el.style.setProperty`)으로 값을 넣어 CSP에 막히지 않는다 — 부품은 `fill: 'var(--atlas-g-…)'` 같은 변수 **참조**만 이 prop으로 쓴다. (3) `dangerouslySetInnerHTML`·`<style>` 요소 만들기·`CSSStyleSheet.insertRule`은 쓰지 않는다. (4) 변수 **정의**(새 값)를 `style={{ '--atlas-…': … }}`로 만들지 않는 것은 CSP 때문이 아니라 단일 출처 규칙(BR80.5) 때문이다 |
| CSP 머리 | 바꾸지 않는다. 기존 `src/server/http/app.ts` 머리 시험이 그대로 지킨다 |
| 확인 | 끝-끝: 기존 `watchCsp`로 위반 0건(위 (1)이 생기면 잡힘) + (부품을 실제로 쓰는 첫 화면은 U11 간트·그래프라, `fill: var(--atlas-…)`를 쓴 부품의 CSP 확인은 그 단위 끝-끝의 `watchCsp`가 맡는다. U10에서는 부품 시험이 style prop이 변수 참조뿐임을 확인한다) + 진입 CSS 응답 본문에 `--atlas-g-phase-inception`이 있는지 + 라이트·다크에서 `getComputedStyle(document.body).getPropertyValue('--atlas-g-trace-broken')` 값이 목록 값 |

## 2. 데이터 접근 없음 (NFR2.2, NFR5.1, NFR11.1)

ESLint `no-restricted-imports` 블록 하나를 `src/web/**` 블록 **뒤**에 더한다. flat config에서 뒤 블록의 `no-restricted-imports` 옵션은 앞 블록 옵션을 합치지 않고 통째로 바꾸므로(지금 `src/web/u8-reports-analytics/**` 블록이 기존 목록을 다시 적는 것과 같은 이유), 새 블록은 `src/web/**` 블록의 `paths`(markdown 모듈, export 라이브러리)와 `patterns`(webServerImports, timeRulesInternals, markdownFolderStatic, u5ServerInternals, u6ServerWhole, u7Whole, u8Whole, u8ServerWhole) **전부를 같은 상수로 다시 담고** 그 위에 아래를 더한다.

| 대상 파일 | 더하는 금지 | 이유 |
|---|---|---|
| `src/web/app-shell/visual/**` | `../router.ts`, `../registry.ts`, `../ShellLayout.tsx`, `../../api/**`, `../../u*/**`(다른 화면 단위) | 언어·테마·문구(`../messages.ts`, `../shell-context.tsx`)만 읽고 데이터·라우팅을 갖지 않음(BR83.2). 서버·fs는 위에서 다시 담은 기존 금지가 막음 |
| `src/shared/time-rules/**` | 바꾸지 않음(기존 규칙 그대로) | — |

경계 시험: 새 파일 `tests/u10-visual-kit/server/lint-boundaries.test.ts`(지난 단위들과 같은 방식 — ESLint를 코드로 돌려 결과 확인). 줄: visual 폴더에서 api-client 가져오기 → 오류, router 가져오기 → 오류, 다른 단위 화면 가져오기 → 오류, `messages.ts` 가져오기 → 허용, **기존 금지 유지**: time-rules 내부 파일 직접 가져오기 → 오류, markdown 정적 가져오기 → 오류.

## 3. 글자로만 그리기 (NFR2.3)

- 부품 props의 글자(`label`, `text`, `name`)는 React 글자 자식이나 SVG `<text>` 자식으로만 넣는다. `dangerouslySetInnerHTML`은 쓰지 않는다(기존 ESLint `react/no-danger`).
- `aria-label`·`aria-valuetext`도 같은 글자를 속성 값으로 넣는다(React가 이스케이프).
- 시험 벡터: `label = '<img src=x onerror=alert(1)>'`이 화면에 글자 그대로 보이고 `img` 요소가 생기지 않음.

## 4. 시험 데이터 (NFR4.1)

- 시간 함수·부품 시험의 사람 이름·시각은 지어낸 값(`이수진`, `박민호` 같은 지난 인텐트의 지어낸 이름과 2026년 고정 시각). 색 일치 시험이 읽는 것은 설치본 Cloudscape CSS뿐이다.

## 5. 입력 방어 (NFR6.1)

| 입력 | 처리 |
|---|---|
| end ≤ start 구간, NaN 시각 | 버림(결과에 넣지 않음) |
| 빈 runs·events | 빈 배열 / 0 |
| 모르는 SemanticMeaning(실행 중) | `neutral` 색 + "알 수 없음" 글자 |
| 모르는 시간대 이름 | NFR6.1 범위 밖의 예외: 시간대는 사람·기록에서 오는 입력이 아니라 서버가 시작 때 정해(기존 `config.ts`, 검증됨) 넘기는 값이다. 그래서 `Intl`의 RangeError를 그대로 던져 프로그래밍 오류를 드러낸다(시험으로 확인) |
