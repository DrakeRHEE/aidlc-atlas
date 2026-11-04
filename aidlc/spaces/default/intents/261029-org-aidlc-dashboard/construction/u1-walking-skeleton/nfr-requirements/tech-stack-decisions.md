# 기술 스택 결정 — U1 걷는 뼈대 (앱 전체에 적용)

> 입력: 이 단계의 `nfr-requirements-questions.md`(Q1, Q2), `inception/contract-design/contract-summary.md`(C12 열린 질문: 서버·화면 같은 언어), `inception/refined-mockups/design-system-mapping.md`(Cloudscape), 팀 작업 방식(team.md Code Style, Testing Posture). U1이 정한 스택은 U2~U8도 그대로 쓴다.

## 결정

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| 언어 | TypeScript (strict) — 서버·화면·공유 모듈 모두 | C12 시간 계산 모듈을 서버(U8 기간 요약)와 화면(U4 그래프)이 같은 코드로 씀. 계약의 형식을 타입으로 그대로 옮김 | Python 서버 + TS 화면: C12를 대안 계약으로 바꿔야 하고 실행 준비가 두 갈래 |
| 런타임 | Node.js, `engines: >=22` (GitHub Actions는 22와 LTS 24 두 가지, 이 컴퓨터는 26.13.0) | 가장 넓게 쓰이는 런타임이고, Vite·Cloudscape·Playwright와 함께 쓴 사례가 가장 많음 | Bun: 빠르지만 이 조합의 사례가 적음 |
| 서버 | Fastify | 요청 스키마 검사, Host·Origin 검사 훅, 정적 파일 서빙(`@fastify/static`), 서버를 띄우지 않고 요청을 넣어 보는 시험(`inject`) | Express: 스키마 검사를 따로 붙여야 함. Hono: 가볍지만 정적 서빙·플러그인 생태계가 작음 |
| 화면 | React + Vite + Cloudscape Design System | Cloudscape가 React 전용. Vite는 빌드가 빠르고 설정이 적음 | — (Cloudscape가 React를 정함) |
| 시험 | Vitest + `@vitest/coverage-v8`, React Testing Library | 서버·화면을 한 시험 도구로. 줄 커버리지 80% 기준을 도구 설정으로 강제 | Jest: ESM·TypeScript 설정이 더 많음 |
| 끝-끝 시험 | Playwright + `@axe-core/playwright` (Q2) | 앱을 실제로 띄워 브라우저로 누름. 같은 시험에서 접근성 자동 점검(NFR7) | API 수준만: 걷는 뼈대의 "화면에 보임"을 증명하지 못함 |
| 로그 | pino(Fastify 내장) + `pino-pretty`(대화형 터미널용, 같은 스레드 스트림) | 비기능 설계 Q1의 자동 전환. 작업자 스레드 transport를 쓰지 않아 종료 직전 줄을 잃지 않음 | — |
| 린트·포맷 | ESLint(flat config + typescript-eslint, react-hooks) + Prettier | team.md Code Style의 TypeScript 표준 | — |
| 패키지 | npm, `package-lock.json` 커밋 | Node와 함께 깔리고 추가 설치가 없음 | pnpm·yarn: 추가 설치 필요 |
| 저장소 모양 | 패키지 하나. `src/server`(서버), `src/web`(화면), `src/shared`(공유 모듈·계약 타입), `demo/workspaces`(고정 데모), `tests/e2e` | 1인 개발, 배포 단위 하나(Units Generation Q5). 작업 단위는 `src/*/u<n>-*` 폴더와 등록 파일(C13)로 나눔 | 여러 패키지 묶음(monorepo): 지금 규모에 과함 |

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm install` | 의존 설치 (처음 한 번). `npx playwright install chromium`은 끝-끝 시험을 돌릴 때 한 번 |
| `npm start` | `npm run build`(빌드 결과가 최신이면 건너뜀) 뒤 `npm run serve`. 문서화된 실행 명령 하나 (NFR10) |
| `npm run build` | 화면 빌드(Vite) + 서버 컴파일(tsc) |
| `npm run serve` | 빌드된 결과로 `127.0.0.1:${ATLAS_PORT:-4780}`에 띄움. 시간 목표(NFR1.1)는 이 구간 |
| `npm run dev` | 개발용: 서버와 화면을 고치면 바로 다시 불러옴 |
| `npm run lint` | ESLint + Prettier 검사 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest 단위·통합 시험 + 줄 커버리지 80% 검사 (기준 미달이면 실패) |
| `npm run test:e2e` | Playwright 끝-끝 시험 + 접근성 점검 |
| `npm run verify` | 위 lint → typecheck → test → test:e2e를 차례로. 네트워크 없이 돈다. 병합 전 로컬 검사와 GitHub Actions가 같은 명령을 씀 (team.md Testing Posture) |
| `npm run audit` | `npm audit --audit-level=high`. 네트워크가 필요하고 결과가 취약점 공지에 따라 바뀌므로 `verify`와 따로 둔다 (NFR2.6) |

`npm run verify`는 Construction 검증 명령의 후보다. 첫 체크포인트 전에 요청자에게 승인을 묻는다.

GitHub Actions는 Node 22(최소 버전)와 24(LTS) 두 가지로 `verify`를 돌린다. 이 컴퓨터의 26은 로컬 검사로 확인한다.

## 품질·접근성 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR9.1 | 줄 커버리지 80% 이상. Vitest 설정의 기준값으로 강제하고, 미달이면 `npm test`가 실패한다. 기준을 낮추지 않는다 | `npm test` |
| NFR9.2 | ESLint·Prettier·`tsc --noEmit`가 오류 없이 통과해야 병합한다 | `npm run lint`, `npm run typecheck` |
| NFR9.3 | 끝-끝 시험: 앱을 띄워 탐색 트리 → 인텐트 목록 → 상세 머리를 실제로 누르고, 데모의 조직·프로젝트·팀·인텐트가 보이는지 확인 (Q2) | `npm run test:e2e` |
| NFR9.4 | 병합 전 로컬에서 `npm run verify`가 통과하고, `main` 푸시 때 GitHub Actions가 같은 명령을 돌린다 (team.md Testing Posture) | CI Pipeline 단계에서 구성 |
| NFR7.1 | 화면은 Cloudscape 구성 요소로 만들고, 끝-끝 시험에서 axe 자동 점검의 심각·중대 위반이 0건이어야 한다 (WCAG 2.1 AA 목표) | `npm run test:e2e` |
| NFR7.2 | 상태는 아이콘과 글자로 보이고(색만으로 구분하지 않음, BR5.6), 트리·목록·경로 표시를 키보드만으로 쓸 수 있다. 트리의 화살표 키 조작(AC2.2.2)은 U3 | 끝-끝 시험의 키보드 시나리오 |

## 버전 고정

- 각 의존은 코드 생성 시점의 최신 안정 버전을 `package-lock.json`으로 고정한다. 주 버전 올리기는 별도 작업으로 한다.
- 의존을 더할 때는 `npm run audit`에서 높음 이상이 없어야 한다(security-requirements.md NFR2.6).

## Assumptions & Open Questions

None.
