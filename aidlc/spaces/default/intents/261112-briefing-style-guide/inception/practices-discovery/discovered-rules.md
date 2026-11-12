# 발견한 강제 규칙

> 인텐트 `261112-briefing-style-guide`, 2026-11-12, 기준 커밋 `6efaec8`. 리드 통합본이며 세 부분으로 적는다.
> (1) 저장소의 설정·스크립트가 **도구로 직접 강제하는 규칙**: 지금 상태를 확인한 것이고, 승격 대상은 아니다. 근거는 `evidence.md` 1·2절에 있다.
> (2) 초안의 **강제 조건 후보 C1~C6이 인터뷰에서 어떻게 정해졌는지**: 근거는 `evidence.md` 6절에 있다.
> (3) 사람이 말한 강제 조건(`## Mandated` / `## Forbidden`): project.md로 승격되는 형식이다. 이미 확정된 규칙은 중복 승격을 피하려고 글자 그대로 다시 적었고, 이번 인터뷰 Q6 B로 새 규칙 둘을 더했다.

## 1. 저장소가 도구로 강제하는 규칙 (2026-11-12 현황)

| 규칙 | 강제 장치 | 확인한 값 |
|---|---|---|
| 모듈 경계·읽기 전용·보안 구조 규칙 | `eslint.config.js`의 `no-restricted-imports`/`no-restricted-syntax`/`no-restricted-globals` | 경계 **메시지 41개**(`message:` 개수, 직전 34개). 단위 서버 코드에서는 `fetch`·`XMLHttpRequest`·`WebSocket`을 금지한다. 위반하면 `npm run lint`와 verify가 실패한다 |
| 줄 커버리지 바닥 | `vitest.config.ts` `thresholds: { lines: 80, ... }` | 전체 80%(실측 97%) |
| 경로별 커버리지 | `vitest.config.ts` `PATH_TARGETS` → `pathTargets()`가 경로마다 `lines: 95`를 준다 | **48곳**(직전 32곳). 소유 단위 목록이 있어 단위 범위로 실행할 때도 강제된다 |
| 시간 시험 격리 | `vitest.config.ts` `perf` 프로젝트 | **6파일**, `fileParallelism: false`, `sequence: { groupOrder: 1 }` |
| 묶음 크기 한도 | `scripts/check-bundle.mjs` | 진입 `ENTRY_GZIP_LIMIT`는 **709,610B** gzip이다. 지연 청크는 9종이고, 각각 한도가 있다 |
| 진입 금지 문자열 | `scripts/check-bundle.mjs` `ENTRY_FORBIDDEN_TEXTS` + `checkEntryTexts` | 지금 1개(색 토큰 표). 이번 인텐트에서 서버 전용 Bedrock 클라이언트의 표지 문자열을 더한다(team-practices Code Style, Q1) |
| 커밋 전 검사 구성 | `package.json` `verify` | lint → typecheck → `demo:audit:check` → test(커버리지) → test:e2e → check:bundle |
| 푸시 뒤 재검사 | `.github/workflows/ci.yml` | 같은 `npm run verify`를 Node 22·24로 돌리고, 따로 `npm audit --audit-level=high`를 돌린다. 권한은 `permissions: contents: read`이고, 비밀 값·AWS 자격 증명·배포 작업은 없다 |
| 형식 | `.prettierrc` | `singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi: true` |
| 끝-끝 실행 환경 | `playwright.config.ts` | chromium, `workers: 1`, `retries: 0`, CI에서 `forbidOnly`, `127.0.0.1` 실제 빌드 |
| 접근성·콘솔 청결 | `tests/e2e/helpers/axe.ts`·`problems.ts` | axe 위반 0건(등급 무관, 라이트·다크), 콘솔·페이지 오류·4xx/5xx 0건 |
| 의미 색 고정 | `tests/u28-visual-polish/server/meaning-colors.test.ts`(AC9.1.1) | 허용 목록 2항목. 이번 인텐트에서 0개로 줄이고, 검사를 hex·`font-size`·간격까지 넓힌다(Q7) |
| 설정 파일 비밀 값 차단 | `src/server/app-settings/secret-guard.ts` | 설정 섹션에 비밀 값이 들어가면 막고, 환경변수 이름만 저장한다 |

## 2. 초안 후보의 결정 결과

| 후보 | 내용 | 결정 |
|---|---|---|
| C1 | 관리자 권한 AWS 프로필을 앱과 시험에 쓰지 않고, 전용 최소 권한 프로필을 쓴다 | **강제 규칙 아님**: Q4 B. team-practices Deployment에 팀 관행으로만 적었다 |
| C2 | AWS 키·비밀 값을 저장소·앱 설정에 넣지 않고, 설정에는 프로필 이름·리전만 둔다 | **강제 규칙 아님**: Q4 B. Deployment 팀 관행으로 적었다. `secret-guard.ts`가 설정 파일 쪽 일부를 이미 강제한다 |
| C3 | 자동 시험과 CI는 바깥 모델을 부르지 않는다 | **강제 규칙 아님, 팀 규칙 + 도구 강제**: Q5 A. Testing Posture에 적었다. eslint 경계, 가짜 클라이언트, CI에 자격 증명 없음으로 강제한다 |
| C4 | 바깥 모델에 기록 원문을 보내지 않는다 | **Forbidden으로 확정**: Q6 B. 아래 `## Forbidden` 두 번째 줄 |
| C5 | 사실 묶음과 응답 원문을 로그에 남기지 않는다 | **Forbidden으로 확정**: Q6 B. 아래 `## Forbidden` 세 번째 줄로, 기록 원문과 모델 응답 원문을 로그에 쓰지 않는다는 문장으로 다듬었다 |
| C6 | 실제 바깥 모델 호출은 요청자가 그때그때 승인한 수동 확인으로만 한다 | **강제 규칙 아님, 팀 관행**: Q3 B. Testing Posture에 절차로 적었다(회사 데이터 외부 전송 허용 확인 → 요청자가 고른 가명 처리 실제 데이터 사실 묶음 → 그 자리 승인 → 숫자·코드만 기록) |

바깥 전송 기본 꺼짐, 동의 화면, 사실 묶음 미리보기, 사람 이름·이메일 기본 가명은 강제 규칙이 아니다. 이번 인텐트의 요구사항으로 다룬다(Q6 B).

## Mandated

None.

## Forbidden

- NEVER 실제 사내(회사) 데이터는 절대 저장소에 커밋하지 않는다. 테스트·시연·예시 데이터를 포함해 저장소에 들어가는 데이터는 데모 데이터만 쓴다. (Q10)
- NEVER 기록 원문(질문·답변·문서 본문)을 바깥 모델에 보내지 않는다. 바깥 모델에는 서버가 기존 값으로 만든 사실 묶음만 보낸다. (Q6 B)
- NEVER 기록 원문이나 모델 응답 원문을 로그에 쓰지 않는다. 바깥 모델 호출의 로그에는 토큰 수·비용·결과 코드만 남긴다. (Q6 B)

## Assumptions & Open Questions

- [assumption] 1절의 규칙들은 도구가 이미 강제한다. 그래서 team.md/project.md로 승격하지 않는다(org.md "린터가 이미 다루는 것은 따로 제안하지 않는다").
- [assumption] 첫 Forbidden 줄은 이미 확정된 project.md 규칙이다. 중복 승격을 피하려고 글자 그대로 다시 적었고, 끝의 `(Q10)`은 첫 인텐트 질문 번호다. 새 두 줄의 `(Q6 B)`는 이번 인텐트 인터뷰 번호다.
- 이번 답에서 새로 생긴 Mandated는 없다(Q1·Q5·Q7·Q8은 team.md 관행으로, Q4는 Deployment 관행으로 들어갔다).
