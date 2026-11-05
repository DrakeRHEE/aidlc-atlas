# 기술 스택 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`의 `package.json`(버전 범위 그대로), `tsconfig*.json`, 설정 파일. 설치된 정확한 버전(`package-lock.json`)은 열지 않았다.

## 언어와 실행 환경

| 항목 | 값 | 근거 |
|---|---|---|
| 언어 | TypeScript `~6.0.3` (ESM, `"type": "module"`) | `package.json`, `tsconfig.json` |
| 컴파일 목표 | ES2023, `moduleResolution: bundler`(화면·시험), 서버는 `NodeNext` + `rewriteRelativeImportExtensions`로 `.ts` import를 `.js`로 바꿔 냄 | `tsconfig.server.json` |
| 엄격 옵션 | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedModules` | `tsconfig.json` |
| Node.js | `>=22` (CI 행렬 22, 24) | `package.json` engines, `ci.yml` |
| 운영체제 | macOS, Linux 지원. Windows 데이터 폴더 경로는 자리만 있고 시험하지 않음 | `README.md` |
| 스크립트 | Node `.mjs` (`scripts/`) + `.d.mts` 형식 선언 | `scripts/` |

## 서버

| 라이브러리 | 버전 범위 | 용도 |
|---|---|---|
| fastify | `^5.12.8` | HTTP 서버, JSON 스키마 검증(Ajv, removeAdditional), `maxParamLength: 20000` |
| @fastify/static | `^10.1.8` | `dist/web` 제공 |
| pino | `^10.4.0` | 구조화 로그(JSON) |
| pino-pretty | `^13.2.0` | 대화형 터미널 한 줄 로그(같은 스레드 스트림) |
| isomorphic-git | `^1.44.10` | Git 이력 읽기(첫 커밋 작성자, 표식 이력)와 Git 호스팅 복제·가져오기. git 프로그램은 쓰지 않는다 |
| Node 내장 | `node:fs/promises`(읽기는 record-reader `safe-fs.ts`만, 쓰기는 app-settings·source-registry/git만), `node:crypto`(SHA-256 커서, UUID) | ESLint 경계 |

## 화면

| 라이브러리 | 버전 범위 | 용도 |
|---|---|---|
| react, react-dom | `^19.3.1` | UI (`StrictMode`, `createRoot`, `useSyncExternalStore` 라우터) |
| @cloudscape-design/components | `^3.0.1407` | AppLayout, SideNavigation, Table, Container, Header, KeyValuePairs, Tabs, Select, DateRangePicker, Autosuggest, TreeView, SplitPanel, Modal, Flashbar, StatusIndicator, ExpandableSection, ToggleButton, SegmentedControl, I18nProvider 등 41종 사용. 차트 부품(bar/pie/line/area/mixed)은 같은 패키지에 있으나 쓰지 않는다 |
| @cloudscape-design/global-styles | `^1.0.71` | 전역 CSS, `applyMode(Mode.Light|Dark)` |
| react-markdown | `^10.1.0` | 산출물 `.md` 보기(지연 묶음 `markdown`) |
| remark-gfm | `^4.0.1` | 표·목록 |
| html-to-image | `~1.11.13` | 보고 PNG·PDF 그리기(지연 묶음 `report-export`) |
| jspdf | `~4.2.1` | 보고 PDF |
| 직접 구현 | SVG(의사결정 그래프), CSS 막대(비용 비중, 품질), history 라우터, 문구 카탈로그(`{name}` 치환) | `src/web/**` |

## 빌드

| 도구 | 버전 범위 | 용도 |
|---|---|---|
| vite | `^8.3.5` (Rolldown, `codeSplitting.groups`) | 화면 빌드(root `src/web`, `assetsInlineLimit: 0`, 매니페스트, 해시 이름), 개발 서버 127.0.0.1:5173 → `/api` 프록시 |
| @vitejs/plugin-react | `^6.2.1` | JSX |
| typescript (tsc) | `~6.0.3` | 서버 빌드(`dist/server`), 타입 검사 3회(server, web, 시험·설정) |
| scripts/build.mjs | — | 입력 해시가 같으면 빌드 건너뜀(`dist/.atlas-build-stamp`) |
| scripts/check-bundle.mjs | — | 지연 묶음 크기 150KB(gzip)와 정적 도달 금지 검사 |

## 품질 도구

| 도구 | 버전 범위 | 용도 |
|---|---|---|
| eslint | `^9.39.5` (flat config) | 타입 인식 규칙 + 모듈 경계·보안 규칙(`eslint.config.js`) |
| typescript-eslint | `^8.72.1` | TS 규칙 |
| eslint-plugin-react / react-hooks | `^7.37.5` / `^7.1.1` | React 규칙 |
| eslint-config-prettier | `^10.1.8` | 포맷 충돌 끔 |
| prettier | `^3.9.10` | `singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi` |
| vitest | `^5.0.5` | 단위·통합 시험(프로젝트 4개) |
| @vitest/coverage-v8 | `^5.0.5` | 줄 커버리지(전체 80%, 경로별 95%) |
| jsdom | `^30.1.3` | 화면 시험 환경 |
| @testing-library/react / dom / user-event | `^16.3.3` / `^10.4.2` / `^14.6.8` | 화면 시험 |
| @playwright/test | `^1.64.1` | 끝-끝 시험(chromium, ko-KR) |
| @axe-core/playwright | `^4.14.0` | 접근성(serious·critical 위반 0) |
| selfsigned | `^5.5.0` | 시험용 가짜 HTTPS Git 서버 인증서 |

## CI / 배포

- GitHub Actions(`.github/workflows/ci.yml`): `main` 푸시·수동 실행, `ubuntu-latest`, Node 22·24, `npm ci` → Playwright chromium(캐시) → `npm run verify`; 별도로 `npm audit --audit-level=high`. 실패 시 `playwright-report/`, `test-results/`를 7일 보관.
- 배포: 로컬 실행(`npm start` = build + serve). 컨테이너·클라우드 배포 설정 없음. 출시는 태그로 구분.

## 이번 인텐트의 제약과 스택

- "새 실행 의존 최소화": 도넛·추이 선은 `@cloudscape-design/components`의 차트 부품으로 새 의존 없이 가능하다(지금 미사용이라 첫 도입). 간트·히트맵·추적 트리는 이미 그래프에서 쓰는 직접 SVG 방식을 따를 수 있다.
- 디자인 토큰 패키지(`@cloudscape-design/design-tokens`)는 의존 목록에 없다. 의미 색을 토큰으로 맞추려면 새 의존이 되거나, 지금처럼 앱 안 색 상수(테마별 맵)로 둬야 한다.
- 파비콘은 `src/web/` 아래 정적 파일로 두면 Vite가 해시 없이 또는 해시로 내고, CSP `img-src 'self'`에 맞는다.
