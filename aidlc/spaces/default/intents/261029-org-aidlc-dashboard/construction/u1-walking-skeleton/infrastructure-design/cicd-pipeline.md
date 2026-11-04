# CI/CD 파이프라인 — U1 걷는 뼈대 (앱 전체에 적용)

> 입력: `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`(명령, Node 22·24), `construction/u1-walking-skeleton/nfr-design/security-design.md`(NFR2.6 audit), `infrastructure-specification.md`, 이 단계의 `infrastructure-design-questions.md`(Q1), team.md(Way of Working, Testing Posture, Deployment).
>
> 실제 GitHub Actions 파일(`.github/workflows/`)은 뒤의 CI Pipeline 단계에서 이 설계대로 만든다. 이 문서는 무엇을 어떤 순서로 돌리는지 정한다.

## 흐름

1. **Bolt 브랜치에서 개발**: 작업 단위마다 짧게 사는 워크트리 브랜치. 커밋은 자유.
2. **병합 전 로컬 검사**: 이 컴퓨터(macOS, Node 26)에서 `npm run verify`를 돌린다. 네트워크가 되면 `npm run audit`도 돌린다. 둘 다 통과해야 병합한다(team.md Testing Posture).
3. **`main`에 스쿼시 병합**: Bolt 이름의 커밋 하나(team.md Way of Working). PR과 다른 사람 리뷰는 두지 않는다(1인 개발).
4. **`origin`에 푸시**: GitHub Actions가 돈다.
5. **GitHub Actions 검사**: 아래 작업 두 개.
6. **시연 배포**: GitHub Actions가 통과한 `main` 커밋에만 태그(`v0.1.0` 등)를 붙여 푸시한다. 시연 컴퓨터에서 태그를 체크아웃하고 `npm ci && npm start`.

## 관문의 위치 (병합을 실제로 막는 것)

- 병합은 로컬에서 하고 그 뒤에 푸시하므로, **병합을 실제로 막는 관문은 2단계의 로컬 검사뿐**이다. GitHub Actions는 병합 뒤의 **확인용**이다. 비공개 저장소의 GitHub Free에서는 브랜치 보호로 병합을 강제할 수도 없다.
- team.md Code Style의 "린트·포맷 검사는 GitHub Actions에서 돌고, 실패하면 병합(`main` 반영)을 막는다"는 문구와 이 점이 다르다. 이 차이는 요청자에게 알리고 정하게 한다(필요하면 learnings로 team.md 문구를 고침).
- **`main`에서 Actions가 실패하면**: 다음 Bolt를 병합하기 전에 고친다. 고치는 커밋은 `main`에 바로 올려도 된다(fix-forward). 그 사이 시연 태그는 붙이지 않는다. 실패 원인이 Node 22에만 있으면 로컬에서 Node 22로 재현해 고친다.

## GitHub Actions 작업

| 작업 | 실행 조건 | 단계 | 실패 의미 |
|---|---|---|---|
| `verify` | `main` 푸시, 수동 실행 (team.md대로 Bolt 브랜치는 푸시하지 않음) | ubuntu-latest × Node {22, 24}: 체크아웃 → Node 설치(npm 캐시, 키 = `package-lock.json` 해시) → `npm ci` → `npx playwright install --with-deps chromium`(브라우저 파일은 Playwright 버전을 키로 캐시, 시스템 라이브러리는 매번 설치) → `npm run verify` | 린트·타입·시험·커버리지 80%·끝-끝·접근성 중 하나 실패 |
| `audit` | `main` 푸시(= 푸시마다, 푸시하는 브랜치가 `main`뿐), 수동 실행 | ubuntu-latest × Node 24: `npm ci` → `npm run audit` | 높음 이상 취약점. 코드 변화 없이 새 공지로 실패하면 다음 Bolt에서 의존을 올림(NFR2.6) |

- 같은 브랜치에 새 푸시가 오면 진행 중인 이전 실행을 취소한다(`concurrency: group = 작업 + 브랜치, cancel-in-progress: true`). 쓸모없어진 실행이 무료 시간을 쓰지 않게 하기 위해서다.
- 외부 Action은 고정한다. GitHub 공식(`actions/checkout`, `actions/setup-node`, `actions/cache`)은 주 버전 태그로, 그 밖의 것은 커밋 SHA로 고정한다.

| 단계 → 관문 | 관문 |
|---|---|
| `npm run lint` | ESLint·Prettier 오류 0 (NFR9.2) |
| `npm run typecheck` | `tsc --noEmit` 오류 0 (NFR9.2) |
| `npm test` | Vitest 통과 + 줄 커버리지 80% 이상 (NFR9.1) |
| `npm run test:e2e` | Playwright 통과, axe 심각·중대 0, CSP 위반 0, 시간 목표(CI 2배 여유) (NFR9.3, NFR7.1, NFR2.5) |
| `npm run audit` | 높음 이상 0 (NFR2.6) |

## 비밀 값

- U1의 CI에는 비밀 값이 없다(외부 서비스를 부르지 않음, 저장소 내용과 공개 npm만 씀).
- U2에서 Git 호스팅 출처 시험에 토큰이 필요하면 GitHub 저장소 Secrets에 `AIDLC_ATLAS_` 이름으로 넣고, 그 작업에만 환경 변수로 준다. 로그에 찍지 않는다(NFR2.4).
- 작업 권한은 `permissions: contents: read`로 최소화한다.

## 배포 전략과 되돌리기

- 서버 환경이 없으므로 블루그린·카나리·롤링 배포는 없다. "배포" = 태그를 붙인 `main`을 이 컴퓨터에서 띄우는 것(team.md Deployment).
- 되돌리기: 직전 태그(또는 직전 `main` 커밋)를 체크아웃해 `npm ci && npm start`. 저장 데이터가 없어 데이터 되돌리기는 없다.
- 환경 승격(스테이징 → 운영)은 사내 AWS 웹앱으로 옮기는 다음 인텐트에서 org.md 기본값(병합 시 스테이징 자동 배포, 운영은 수동 승인)으로 다시 정한다.

## 무료 실행 시간 관리

- 저장소는 비공개이고 GitHub Free다. Linux 실행 시간은 월 2,000분이다(Q1 메모). macOS 실행은 쓰지 않는다(Q1).
- 어림(실측 전): 푸시 한 번에 청구되는 시간은 `verify` 두 개(각 약 5~6분) + `audit` 약 1분 = 약 11~13분이다(작업마다 분 단위로 올려 셈). 이번 인텐트의 푸시를 30번 안팎으로 보면 약 400분이다. 첫 Bolt를 푸시한 뒤 GitHub의 실제 실행 시간으로 이 어림을 다시 적는다.
- 한 달 사용량이 1,600분(80%)을 넘으면 `verify`의 Node 22 실행을 주 1회 수동 실행으로 돌리고, 푸시 때는 Node 24만 돌린다.
- 한도를 넘으면 그달에는 Actions가 멈춘다. 병합 전 로컬 검사(2단계)는 그대로라 병합 관문은 유지된다.

## Assumptions & Open Questions

None.
