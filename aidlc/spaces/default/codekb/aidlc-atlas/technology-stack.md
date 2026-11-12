# 기술 스택 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 버전은 `package-lock.json`(lockfileVersion 3)에 설치된 값이고, 괄호 안은 `package.json`의 범위다.

## 1. 언어·런타임

| 항목 | 값 | 근거 |
|---|---|---|
| 언어 | TypeScript 6.0.3(`~6.0.3`), ESM(`"type": "module"`) | `package.json`, `tsconfig*.json` |
| 컴파일 목표 | ES2023, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedModules` | `tsconfig.json` |
| 서버 모듈 해석 | NodeNext, `rewriteRelativeImportExtensions`(소스는 `.ts` 확장자로 가져옴) | `tsconfig.server.json` |
| 런타임 | Node.js `>=22`(CI는 22·24, 로컬 개발은 26 기록이 있음) | `package.json` engines, `ci.yml` |
| 개발 실행 | Node의 타입 제거 실행(22.18+ 기본, 그 전에는 `--experimental-strip-types`) + `--watch` | `scripts/dev.mjs` |
| 스크립트 | 순수 JS `.mjs`(+ 타입 선언 `.d.mts`) | `scripts/` |
| 문서·메시지 언어 | 코드 주석·식별자는 영어, README·화면 메시지는 한국어(영어 메시지 묶음도 있음) | team.md Code Style |

## 2. 서버

| 라이브러리 | 버전 | 쓰임 |
|---|---|---|
| fastify | 5.12.8 (`^5.12.8`) | HTTP 서버, JSON 스키마(Ajv 8.20.0 간접), 플러그인 등록, `LogController` |
| @fastify/static | 10.1.8 | `dist/web` 정적 파일 |
| pino | 10.4.0 | 구조화 로그(동기 destination, worker 전송 없음), 필드 가리기 |
| pino-pretty | 13.2.0 | TTY용 한 줄 로그(같은 스레드 스트림) |
| isomorphic-git | 1.44.10 | 감사 파일 첫 커밋 작성자·스탬프 이력(읽기 전용 fs), Git 호스팅 clone/fetch/checkout |
| node 내장 | `fs/promises`, `crypto`(SHA-256, randomUUID), `zlib`(check-bundle), `child_process`(scripts만) | 서버 코드의 프로세스·스레드 사용은 ESLint로 금지 |

데이터베이스·ORM·메시지 큐·캐시 서버는 없다. 저장은 JSON 섹션 파일(앱 데이터 폴더)뿐이다.

## 3. 웹

| 라이브러리 | 버전 | 쓰임 |
|---|---|---|
| react / react-dom | 19.3.1 | 화면, `StrictMode`, `useSyncExternalStore` 라우터 |
| @cloudscape-design/components | 3.0.1407 | AppLayout, SideNavigation, Table, Flashbar, SplitPanel, 차트(PieChart, LineChart), i18n(ko·en) |
| @cloudscape-design/global-styles | 1.0.71 | 전역 CSS, `applyMode(Light/Dark)` → `body.awsui-dark-mode` |
| react-markdown / remark-gfm | 10.1.0 / 4.0.1 | 산출물 보기(원시 HTML 없음, 이미지 안 불러옴), `markdown` 청크 |
| html-to-image / jspdf | 1.11.13(`~`) / 4.2.1(`~`) | 보고서 PNG/PDF, `report-export` 청크 |
| d3-shape / d3-path | 1.3.7 / 1.0.9(간접) | Cloudscape 차트, `cost-charts` 청크 |
| 자체 라우터 | — | `history.pushState/replaceState` + `popstate`, 외부 라우터 라이브러리 없음 |
| 상태 관리 | — | React Context(`ShellProvider`) + 단위별 공급자 + 외부 저장소(`u2 store.ts`). Redux 등 없음 |

## 4. 빌드·번들

| 도구 | 버전 | 설정 |
|---|---|---|
| Vite | 8.3.5 | `vite.config.ts`: root `src/web`, `dist/web`, manifest, `chunkSizeWarningLimit 4096` |
| Rolldown | 1.2.16(Vite 내장) | `rolldownOptions.output.codeSplitting.groups` 11개, `$initial` 태그 그룹 |
| @vitejs/plugin-react | 6.2.1 | JSX 변환 |
| tsc | 6.0.3 | 서버 빌드(`dist/server`, `dist/shared`, 소스맵) |
| 빌드 스탬프 | — | `scripts/build.mjs`: 입력 해시가 같으면 건너뜀(`dist/.atlas-build-stamp`) |
| 묶음 검사 | — | `scripts/check-bundle.mjs`: gzip level 9로 측정(Node 버전마다 수백 바이트 차이) |

## 5. 품질·시험

| 도구 | 버전 | 쓰임 |
|---|---|---|
| Vitest | 5.0.5 | 프로젝트 5개(server·perf·git·memory·web) |
| @vitest/coverage-v8 | 5.0.5 | 줄 커버리지 80%, 경로별 95%(48곳) |
| jsdom | 30.1.3 | web 프로젝트 환경 |
| @testing-library/react · dom · user-event | 16.3.3 · 10.4.2 · 14.6.8 | 화면 시험 |
| @playwright/test | 1.64.1 | 끝-끝(chromium), 실제 빌드에서 |
| @axe-core/playwright | 4.14.0 | 접근성(위반 0건, 밝은·어두운 테마) |
| selfsigned | 5.5.0 | git 프로젝트의 가짜 HTTPS 서버 인증서 |
| ESLint | 9.39.5 | flat config, 경계 규칙 |
| typescript-eslint | 8.72.1 | recommended |
| eslint-plugin-react / react-hooks | 7.37.5 / 7.1.1 | React 규칙 |
| eslint-config-prettier | 10.1.8 | 형식 규칙 끄기 |
| Prettier | 3.9.10 | `singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi` |
| @types/node · react · react-dom | 22.20.5 · 19.3.0 · 19.3.0 | 타입 |

## 6. CI/CD·운영

| 항목 | 값 |
|---|---|
| CI | GitHub Actions(`.github/workflows/ci.yml`): `actions/checkout@v7`, `actions/setup-node@v7`(npm 캐시), `actions/cache@v6`(Playwright 브라우저), `actions/upload-artifact@v7` |
| CI 행렬 | Node 22·24 × `npm run verify`(30분), Node 24 × `npm audit --audit-level=high`(10분) |
| 배포 | 없음(로컬 `npm start`). 시연은 태그 |
| 관측 | pino 로그(stdout)만. 메트릭·추적 시스템 없음 |
| 실행 환경 | macOS·Linux(Windows는 지원하지 않음, README) |

## 7. 외부 서비스

- Git 호스팅(HTTPS, 읽기 전용 토큰은 환경 변수로)만 있다.
- 모델 API(Bedrock 등)나 클라우드 SDK 의존성은 없다. `.mcp.json`의 MCP 서버는 개발 도구이고 앱 런타임과 관계없다(이번 스캔 범위 밖).
