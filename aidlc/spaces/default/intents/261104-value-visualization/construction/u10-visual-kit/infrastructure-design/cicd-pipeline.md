# CI/CD 파이프라인 — U10 공통 시각 부품

> 입력: `construction/u10-visual-kit/nfr-design/{security-design.md, logical-components.md}`, `construction/u10-visual-kit/functional-design/functional-spec.md`(1.2 색 값 지키기 시험 흐름, 1.5 설정), `inception/domain-design/components.md`(VisualKit·TimeRules는 같은 프로세스 안 모듈 — 배포 대상 아님), `construction/u10-visual-kit/nfr-requirements/`(NFR1.1, NFR3.x, NFR9.x, NFR10.x), `.github/workflows/ci.yml`(지금 CI: `main` 푸시마다 Node 22·24에서 `npm run verify`, 의존 검사 job), team.md(로컬 `npm run verify`가 병합 전 검사, GitHub Actions는 푸시 뒤 확인·fix-forward, 로컬 실행만, 태그는 CI 통과 커밋에만).
>
> U10은 배포할 인프라가 없다(같은 Node 프로세스 안 화면 모듈과 공유 함수). 이 문서는 U10이 더하는 검사가 지금 파이프라인의 어디에서 도는지만 적는다. 새 job·새 비밀 값·새 권한은 없다.

## 1. 파이프라인은 그대로

| 단계 | 어디서 | U10 변경 |
|---|---|---|
| 병합 전 검사 | 로컬 `npm run verify` | 없음(명령 그대로). 안에서 도는 검사가 늘어남(2절) |
| 푸시 뒤 확인 | GitHub Actions `verify` job(Node 22·24) | 없음. `ci.yml`을 고치지 않는다 |
| 의존 검사 | GitHub Actions 의존 검사 job(`npm audit`, high 이상) | 없음(새 실행 의존 0개, NFR10.2) |
| 배포 | 로컬 `npm start`(빌드 + 실행, `127.0.0.1`) | 없음 |
| 데이터·쓰기 규칙 | 린트(`eslint .`의 서버 쪽 fs 쓰기 금지 규칙)와 `demo:audit:check`(샘플 감사 기록이 정해진 지어낸 시드로 만든 그대로인지) | 없음. U10은 쓰기 경로가 없고 시험은 지어낸 값만 씀 |

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint visual 폴더 블록(기존 금지 다시 담음 + router·registry·api·다른 단위 금지) | 린트 | NFR2.2, NFR11.1 |
| 경계 린트 시험 `tests/u10-visual-kit/server/lint-boundaries.test.ts` | 시험 | NFR2.2, NFR11.1 |
| 색 일치·대비·CSS 일치·표 완전성 시험(vitest node) | 시험 | NFR3.1, BR80.1·80.3·80.5 |
| 부품 시험(ARIA, 글자로만 그리기, 기호·글자 함께) | 시험 | NFR2.3, NFR3.3, NFR3.4 |
| 시간 함수 시험(서머타임 벡터) + 성능 시험(로컬 200ms, CI 400ms) | 시험 | NFR1.1, NFR7.1, NFR8.1 |
| 날짜 형식 ko·en 시험 | 시험 | NFR8.2 |
| `vitest.config.ts` 설정 시험(`u\d+-`, 소유자 목록) | 시험 | NFR9.2 |
| 커버리지(전체 80%, time-rules 95% — 소유자에 u10 포함) | 시험 + 커버리지 | NFR9.1 |
| 끝-끝 axe 모든 등급(공용 도우미, 라이트·다크) + 계산된 색 변수 확인 + CSP 위반 0건 | 끝-끝 | NFR3.2, NFR2.1 |
| 진입 묶음 한도 `ENTRY_GZIP_LIMIT`(JS + CSS, 정적 도달만) | 묶음 크기 | NFR10.1 |

- 순서: 코드 생성 첫 단계에서 `vitest.config.ts`를 바꾸고(NFR9.2) — server·web 프로젝트 `include`에 `tests/u10-visual-kit/**` 글롭을 더하고(빠지면 새 시험이 조용히 안 돎) `pathTargets()` 정규식을 `u\d+-`로 넓히며, 설정 시험이 두 가지를 모두 확인한다, 이어 `ENTRY_GZIP_LIMIT` 기준값을 변경 전 빌드로 잰다(NFR10.1).
- CI 시간: 새 시험은 수 초 단위다. 끝-끝은 기존 화면 검사를 같은 횟수로 다시 쓰므로(axe 도우미 교체) 시간이 늘지 않는다. `verify` job의 30분 한도 안.

## 3. 실패 때

- 로컬 `verify`가 실패하면 `main`에 커밋하지 않는다(team.md).
- 푸시 뒤 CI만 실패하면(예: CI의 느린 기계에서 성능 시험) 다음 Bolt 전에 고친다(fix-forward). 성능 시험은 이미 CI 판정 한도(400ms)를 따로 둔다.
- `v0.2.0` 태그는 모든 Bolt가 끝나고 CI가 통과한 커밋에만 붙인다(이 단위와 무관).
