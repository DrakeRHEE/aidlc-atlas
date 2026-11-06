# 인프라 명세 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u14-polish-fixes/functional-design/functional-spec.md`, `inception/domain-design/components.md`(AppShell, HttpBoundary, VisualKit, DirectoryQuery — 같은 Node 프로세스), `inception/contract-design/contract-summary.md`(C25, C29), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`), 지금 코드 `src/server/main.ts`, `src/server/http/app.ts`, `src/server/u3-hierarchy-people/register.ts`, `vite.config.ts`.

## 배포 대상

새 인프라는 없다. U14는 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)에 읽기 경로 하나와 정적 파일 하나를 더하고 화면을 다듬는다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 새 서버 경로 | `GET /api/v1/intents/progress`(U3) — 읽기만, no-store |
| 서버 메모리 | 진행률 조회표 `WeakMap<Snapshot, Map<intentKey, IntentRecord>>` 하나(스냅샷이 바뀌면 지난 것은 저절로 놓임, 값은 이미 메모리에 있는 레코드 참조) |
| 정적 자원 | Vite 빌드 묶음(같은 출처 `/assets`), 새 `assets/favicon-<hash>.svg`(1년 불변 캐시 — 해시 이름이라 맞음) |
| CSP | 바뀌지 않음(`img-src 'self' data:`가 같은 출처 SVG를 허용) |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음 |

## 연결

`src/server/main.ts`는 바뀌지 않는다 — U3 경로 플러그인(`createU3`)에 `/intents/progress`가 더해지고, 지난 `cache.directory()` 입구를 쓴다. 화면 쪽은 `App.tsx`에서 `ShellProvider` 안쪽·`RouteOutlet` 바깥에 `NowProvider`와 제목 대상 문맥을 둔다.

## 바뀌는 파일 (빌드·연결 쪽)

`src/web/index.html`(icon 링크), `src/web/favicon.svg`(새), `vitest.config.ts`(include·경로 기준 셋), `eslint.config.js`(title.ts·list-model.ts React 금지 블록 — 지난 웹 금지 목록을 펼쳐 넣음), `src/server/u3-hierarchy-people/routes.ts`, `src/web/app-shell/{App.tsx, registry.ts}`. `main.ts`·`ci.yml`·`scripts/check-bundle.mjs`·`vite.config.ts`·U3 `register.ts`는 그대로(파비콘은 index.html 링크만으로 Vite가 해시 이름을 붙임 — `assetsInlineLimit: 0`이라 data URI가 되지 않음, 빌드 시험이 링크와 파일을 확인. 해시가 안 붙으면 vite 설정이 아니라 링크 경로부터 고친다). `vitest.config.ts` include: server 프로젝트에 `tests/u14-polish-fixes/server/**/*.test.ts`·`tests/u14-polish-fixes/web/**/*.test.ts`, web 프로젝트에 `tests/u14-polish-fixes/web/**/*.test.tsx`. 새 소스·시험 파일은 NFR11.52의 코드 위치(tech-stack-decisions.md)와 logical-components.md 1절이 원본이다.

## 환경 차이

로컬 한 환경뿐이다. 샘플·실제 모드 모두 같은 계산. 끝-끝 시험은 샘플 모드만 쓰고 출처를 바꾸지 않는다. 규모 시험은 메모리 안 합성 스냅샷만 쓴다.

## 되돌리기

문제가 생기면 직전 `main` 커밋(U13, 027a96e)을 체크아웃해 같은 `npm start`로 띄운다(team.md). 저장 데이터 형식이 바뀌지 않아 되돌릴 데이터가 없다. 설정 메뉴는 지난 저장 항목(언어·테마)만 써서 되돌려도 저장값이 그대로 읽힌다.
