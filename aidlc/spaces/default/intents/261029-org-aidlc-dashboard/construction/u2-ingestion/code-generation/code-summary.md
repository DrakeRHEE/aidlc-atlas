# 코드 요약 — U2 수집 완성

> 입력: `code-generation-plan.md`(승인됨, 16단계), `unit-test-instructions.md`, 개발 에이전트 보고, 이 단계에서 다시 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 앱 설정 저장 | `src/server/app-settings/{data-dir,sections,secret-guard,index}.ts` | OS별 데이터 폴더·`ATLAS_DATA_DIR`, 저장소 안 거부(만들기 전 검사), 700/600, 구역 파일 원자적 쓰기·직렬화·무작위 임시 이름, 깨진 파일 `*.broken-<시각>.json`, 토큰 값 저장 거부·`redactSecrets` |
| 기록 읽기 넓히기 | `src/server/record-reader/{audit,cursor,git-history,extras,intent-extras}.ts` + 기존 파일 수정 | 감사 기록 항목 해석(BR9), 커서 이어 읽기(BR10), `createSafeFs(root)`, 읽기 전용·중단 확인 Git fs와 출처당 이력 한 번 훑기(BR12.5, BR12.6), 리뷰 사본·산출물·규칙·문서 색인·설치 기록(BR15) |
| 출처 등록부 | `src/server/source-registry/register.ts` | 등록 검사, `sourceId`, 같은 등록 200, 모드별 활성 출처, 주/대기 출처 |
| Git 동기화 | `src/server/source-registry/git/{http,sync}.ts` | 동기화별 HTTP 클라이언트(같은 출처만, 307·308만 본문 유지, 최종 url, 무응답 30초, 200MB), `onAuth` 사용자 이름 규칙, 임시 폴더 clone + 완료 표식, 첫 쓰기 직전 표식 제거, 쓰기 fs 중단 확인, 출처별 잠금, 동시 3개 |
| 다시 읽기 관리 | `src/server/reread/manager.ts` | `idle`·`reading`·`failed` + 내부 `stopping`, 계기별 처리, 모드 변경 결과 버림, 진행 중 출처 제거, 실패 처리, `reread`·`git-sync` 로그 줄 |
| API | `src/server/u2-ingestion/routes.ts`, `main.ts`, `config.ts` | `/status`(실제 값), `/reload`, `/sources`, `/settings`, 시작 순서 W6 |
| 화면 | `src/web/u2-ingestion/**`, app-shell 수정 | 상단 표시줄(모드·언어·테마·마지막 읽기·읽지 못한 기록·다시 읽기·알림), 설정 화면, 처음 켤 때 안내, en 문구 |
| 데모 | `scripts/make-demo-audit.mjs`, `demo/workspaces/**/audit/*.md` 7개 | 고정 시드 생성기와 결과(보호 장치가 막지 않아 BR14.1 대체 방식은 쓰지 않음) |
| 설정 | `package.json`(isomorphic-git, 개발 selfsigned, `demo:audit*`), `eslint.config.js`(쓰기 fs 경계), `vitest.config.ts`(server·git·memory·web 프로젝트), `playwright.config.ts`, `README.md` | |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- U1 `/status`는 `u1Routes`의 `serveStatus` 옵션(기본 true)으로 끄고, 앱에서는 U2 경로가 실제 `ReadStatus`를 준다.
- C9 레코드의 새 필드는 타입에서 선택 항목으로 두었고(기존 U1 시험 도우미 호환), 읽기 코드는 늘 채운다.
- **계약 C3에 더한 것(더하는 변경)**: `Source.failureMessage`, `Source.registeredAt`, `GET /settings`의 `recoveredSections`(BR6.4 알림용). `failureReason` 값은 늘리지 않았다. 계약 요약에 같이 적어야 한다(아래 "남은 일").
- 깨진 설정 파일 이름은 계획·NFR 설계의 `.broken-<시각>.json`. rules.md BR6.4의 `.corrupt-` 표기와 다르며 설계 문서를 따랐다.
- 합성 기록 20,000항목의 10%는 `HUMAN_TURN`이라 BR9.4로 무시된다. 성능 시험은 해석 20,000개·남는 레코드 18,000개를 함께 확인한다.
- post-startup 다시 읽기는 실제 모드에 Git 호스팅 출처가 있을 때만 돈다.

## 계획과 다른 점

1. U1 시험 5개 파일을 "기대값 갱신"보다 조금 넓게 고쳤다: `routes.test.ts`(`settingsDataMode`), `record-reader.test.ts`(`rules`·`documents`), `app-shell.test.tsx`(등록 단위·en 문구), `web/helpers/fake-api.ts`(`/settings`·`/sources` 응답), `main.test.ts`(시험별 임시 `ATLAS_DATA_DIR` — 실제 데이터 폴더를 건드리지 않게).
2. 화면에서 NFR1.14·BR7.3을 지키려고 더한 것: 읽는 중이거나 모드가 맞지 않으면 `/status`를 1초마다 묻고(평소 10초), 누른 순간부터 "전환 중"을 보이며, 모든 Flashbar에 `ariaRole`.
3. `prettier --write`를 이 단위가 만든·바꾼 경로에 돌렸다(`verify`의 포맷 검사 통과용).
4. 다크 모드 axe 시험은 reduced-motion을 켜고 색 전환이 끝난 뒤 검사한다(전환 중간 색을 읽는 문제).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u2-ingestion` | 파일 18개, 시험 118개 통과 |
| U1 시험 | 83개 통과 |
| `npm run verify` (이 단계에서 다시 실행) | 종료 코드 0 — 린트·Prettier, 타입, `demo:audit:check` 일치, Vitest 31개 파일 201개 통과, 줄 커버리지 94.25%(기준 80%, 바꾸지 않음), Playwright 13개(U1 6 + U2 7) 통과 |

쓰고 실행하지 않은 시험은 없다(성능 6개, 메모리 3개, 가짜 HTTPS Git 서버 17개 모두 실행). GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Major 1 · Minor 4)

- **Major — 감사 기록 외 변경이 안 보임**: `reread/manager.ts`가 감사 기록 커서가 그대로면 이전 스냅샷을 다시 쓰던 `reusable()`을 없애고, 늘 새로 만든 스냅샷을 바꿔 끼운다. 시험 추가: `reread.test.ts` "shows a change to non-audit files on the next read"(새 인텐트 폴더만 더해도 다음 읽기에 보임).
- 줄 서 있던 동기화도 출처 제거 때 시작하자마자 끝나게 함(`git/sync.ts`의 `pending`·`cancelled`).
- 읽기 중 제거된 출처의 커서·Git 캐시를 다음 읽기 상태에서 빼고, 출처 상태를 다시 만들지 않음(`withoutSources`, `updateStates` 대상 거르기).
- 계획 Step 16 마지막 상자 표시.
- README: 토큰 변수 이름은 Git 호스팅 출처에만 쓰고 로컬 출처에서는 무시된다고 적음.
- 다시 돌린 `npm run verify`: 종료 코드 0, Vitest 31개 파일 202개 통과, 줄 커버리지 94.16%, Playwright 13개 통과.

## 남은 일

- (반영함) 계약 요약 C3에 위 세 필드를 더하는 변경으로 적었다.
- rules.md BR6.4의 `.corrupt-` 표기는 다음 문서 수정 때 `.broken-`으로 맞춘다.

## Assumptions & Open Questions

None.
