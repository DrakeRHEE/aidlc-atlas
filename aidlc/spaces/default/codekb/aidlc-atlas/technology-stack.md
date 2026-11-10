# 기술 스택 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 확인. **U15~U21 동안 `package.json`은 한 줄도 바뀌지 않았다**(`git diff b4c9bec..HEAD -- package.json` 비어 있음) — 실행·개발 의존, 명령, 환경 변수 모두 2026-11-07 내용 그대로 유효하다. 버전은 `package.json`의 범위와, 설치된 `node_modules/<pkg>/package.json`의 `version` 값(주요 패키지만 확인)이다.

## 언어와 실행 환경

| 항목 | 값 | 근거 |
|---|---|---|
| 언어 | TypeScript(`~6.0.3`, 설치 6.0.3), ES2023, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly` | `tsconfig.json` |
| 서버 실행 | Node.js `>=22`(CI는 22·24). 빌드 결과 `dist/server/main.js`, 개발은 Node의 TypeScript 타입 지우기(`--watch`, 필요하면 `--experimental-strip-types`) | `package.json` engines, `scripts/dev.mjs` |
| 모듈 | ESM(`"type": "module"`), 서버 NodeNext + `rewriteRelativeImportExtensions`, 화면 bundler 해석 | `tsconfig.server.json`, `tsconfig.web.json` |
| 화면 | 브라우저(React 19, Cloudscape), 언어 ko 기본·en | `src/web/` |
| 운영체제 | macOS·Linux(Windows 미지원) | `README.md` 알려진 한계 |

## 실행 의존(dependencies)

| 패키지 | 범위 | 설치 | 쓰임 |
|---|---|---|---|
| `fastify` | ^5.12.8 | 5.12.8 | HTTP 서버, 라우트 JSON 스키마 검사 |
| `@fastify/static` | ^10.1.8 | 10.1.8 | `dist/web` 정적 파일 |
| `pino` | ^10.4.0 | 10.4.0 | 로그(같은 스레드 destination) |
| `pino-pretty` | ^13.2.0 | — | 터미널용 한 줄 로그 |
| `isomorphic-git` | ^1.44.10 | 1.44.10 | Git 이력 읽기(읽기 전용 fs), Git 호스팅 복제·가져오기 |
| `react`, `react-dom` | ^19.3.1 | 19.3.1 | 화면 |
| `@cloudscape-design/components` | ^3.0.1407 | 3.0.1407 | 화면 부품. 쓰는 부품: AppLayout, SplitPanel, SideNavigation, BreadcrumbGroup, Flashbar, Table, Tabs, TreeView, Container, Header, Box, SpaceBetween, ColumnLayout, Grid, KeyValuePairs, Link, Button, ButtonDropdown, Select, Autosuggest, Input, Textarea, Checkbox, Toggle, ToggleButton, RadioGroup, SegmentedControl, DateRangePicker, Form, FormField, Modal, Popover, Alert, Badge, StatusIndicator, ProgressBar, Spinner, Pagination, TextFilter, ExpandableSection, LiveRegion, Icon, PieChart, LineChart, i18n |
| `@cloudscape-design/global-styles` | ^1.0.71 | 1.0.71 | 전역 CSS, `applyMode`(밝은·어두운) |
| `react-markdown` | ^10.1.0 | 10.1.0 | 산출물 마크다운 보기(지연 묶음 `markdown`) |
| `remark-gfm` | ^4.0.1 | — | 마크다운 표 등 |
| `jspdf` | ~4.2.1 | 4.2.1 | 보고 PDF 내보내기(지연 묶음 `report-export`) |
| `html-to-image` | ~1.11.13 | 1.11.13 | 보고 PNG·PDF 그림(지연 묶음 `report-export`) |

차트는 Cloudscape PieChart·LineChart(같은 패키지, 그 안의 d3-shape·d3-path)와 직접 그린 SVG(간트, 의사결정 그래프, 스파크라인, 게이지, 히트맵)를 쓴다. 별도 차트 라이브러리는 없다.

## 개발 의존(devDependencies)

| 패키지 | 범위 | 설치 | 쓰임 |
|---|---|---|---|
| `vite` | ^8.3.5 | 8.3.5 | 화면 묶음(Rolldown `codeSplitting.groups`), 개발 서버 `127.0.0.1:5173` |
| `@vitejs/plugin-react` | ^6.2.1 | — | React 변환 |
| `typescript` | ~6.0.3 | 6.0.3 | 형 검사(3개 tsconfig), 서버 컴파일 |
| `vitest` | ^5.0.5 | 5.0.5 | 단위·통합 시험(4개 프로젝트) |
| `@vitest/coverage-v8` | ^5.0.5 | — | 커버리지(전체 80%, 경로별 95%) |
| `jsdom` | ^30.1.3 | — | 화면 시험 환경 |
| `@testing-library/react` / `dom` / `user-event` | ^16.3.3 / ^10.4.2 / ^14.6.8 | — | 화면 시험 |
| `@playwright/test` | ^1.64.1 | 1.64.1 | 끝-끝 시험(chromium) |
| `@axe-core/playwright` | ^4.14.0 | — | 접근성 검사(위반 0건, 밝은·어두운) |
| `eslint` | ^9.39.5 | 9.39.5 | 린트(flat config) |
| `typescript-eslint` | ^8.72.1 | — | TS 린트 |
| `eslint-plugin-react`, `eslint-plugin-react-hooks` | ^7.37.5, ^7.1.1 | — | React 린트 |
| `eslint-config-prettier` | ^10.1.8 | — | Prettier와 충돌하는 규칙 끄기 |
| `prettier` | ^3.9.10 | — | 형식(`singleQuote`, `trailingComma: all`, `printWidth: 100`) |
| `selfsigned` | ^5.5.0 | — | Git 시험용 HTTPS 인증서 |
| `@types/node`, `@types/react`, `@types/react-dom` | ^22.20.5, ^19.3.0, ^19.3.0 | — | 형 정의 |

## 빌드·실행 명령

| 명령 | 하는 일 |
|---|---|
| `npm start` | `build` 후 `serve` |
| `npm run build` | `scripts/build.mjs`: 입력 해시가 같으면 건너뜀, 아니면 `vite build`(→ `dist/web`) + `tsc -p tsconfig.server.json`(→ `dist/server`) |
| `npm run serve` | `UV_THREADPOOL_SIZE=16 node dist/server/main.js` |
| `npm run dev` | 서버 `--watch` + Vite 개발 서버(`ATLAS_DEV=1`) |
| `npm run lint` | `eslint .` + `prettier --check .` |
| `npm run typecheck` | 서버·화면·시험 tsconfig 세 번 |
| `npm test` | `vitest run --coverage` |
| `npm run test:e2e` | `playwright test`(빌드 → 임시 앱 데이터 폴더, `ATLAS_DEMO_SELF=off`, 포트 4781) |
| `npm run demo:audit` / `demo:audit:check` | 샘플 감사 기록 생성 / 커밋된 것과 같은지 검사 |
| `npm run check:bundle` | 묶음 크기·도달 검사 |
| `npm run verify` | lint → typecheck → demo:audit:check → test → test:e2e → check:bundle |
| `npm run audit` | `npm audit --audit-level=high` |

## 환경 변수(코드에서 읽는 것)

`ATLAS_PORT`(기본 4780), `ATLAS_DEMO_SELF`(`off`면 이 저장소 자신을 뺌), `ATLAS_DEV`(`1`이면 Vite 출처 허용), `ATLAS_GIT_MAX_BYTES`(기본 120MB), `ATLAS_DATA_DIR`(앱 데이터 폴더), `ATLAS_LOG_LEVEL`(error|warn|info|debug), `ATLAS_LOG_FORMAT`(json|pretty), Git 호스팅 토큰은 출처에 적은 이름의 환경 변수(`tokenEnvVar`)에서 읽는다.

## 데이터 저장

데이터베이스 없음. 메모리 스냅샷 + 앱 데이터 폴더의 JSON 구역 파일(`settings`, `sources`, `org-assignments`(+`-demo`), `people-mapping`(+`-demo`), `catalog`, `catalog-demo`) + `repos/<sourceId>/` Git 복제본.
