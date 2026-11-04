# 빌드 안내 — AIDLC Atlas

> 입력: `package.json`(scripts, engines), U1 `infrastructure-design/infrastructure-specification.md`(로컬 실행, `127.0.0.1`), U1~U8 `code-generation/code-summary.md`, `README.md`.

## 준비

| 항목 | 값 |
|---|---|
| Node.js | 22 이상(`package.json` engines). 이 단계는 Node 26.13.0에서 확인했다 |
| 패키지 설치 | `npm ci` (`package-lock.json` 그대로) |
| 브라우저(끝-끝 시험용) | `npx playwright install --with-deps chromium` (처음 한 번) |
| 네트워크 | 설치와 `npm run audit`에만 필요. 앱과 시험은 바깥에 연결하지 않는다(Git 시험은 시험 안의 가짜 Git 서버) |

## 환경 설정

설정 파일 없이 바로 뜬다(NFR10). 모두 선택이다.

| 변수 | 뜻 | 기본 |
|---|---|---|
| `ATLAS_PORT` | 서버 포트(`127.0.0.1`에만 바인딩) | 4780 |
| `ATLAS_DEMO_SELF` | `off`면 샘플 모드에 이 저장소 자신의 기록을 넣지 않음 | 켜짐(시험·끝-끝은 `off`) |
| `ATLAS_LOG_LEVEL` | 서버 로그 수준(`debug`면 계산 시간 줄도 보임) | info |
| `ATLAS_DEV` | `1`이면 Vite 개발 서버 출처도 허용 | 꺼짐 |

비밀 값은 코드·저장소에 없다. Git 호스팅 토큰 같은 값은 화면의 설정에서 넣고 앱 전용 데이터 폴더(저장소 밖)에 저장된다(U2).

## 빌드

```bash
npm ci
npm run build      # node scripts/build.mjs: 서버(tsc) + 화면(Vite) → dist/
npm run serve      # dist/server/main.js 실행, http://127.0.0.1:4780
# 또는 한 번에
npm start          # build + serve
```

## 빌드 확인

```bash
npm run lint             # ESLint + Prettier
npm run typecheck        # 서버·화면·시험 tsconfig 셋
npm run demo:audit:check # 샘플 기록이 생성기 결과와 같음
npm run check:bundle     # 마크다운 조각·내보내기 조각 크기와 정적 도달 검사
npm run verify           # 위 전부 + 단위·통합 시험(커버리지) + 끝-끝 시험
npm run audit            # 의존 취약점(높음 이상 0), 네트워크 필요
```

## 자주 생기는 문제

| 증상 | 원인·해결 |
|---|---|
| `포트 4780이 사용 중입니다` | 다른 앱이 쓰는 중. `ATLAS_PORT=4790 npm start` |
| 끝-끝 시험이 브라우저를 못 찾음 | `npx playwright install --with-deps chromium` |
| `prettier --check .`가 모르는 파일에서 실패 | 저장소 안에 커밋 안 된 작업 파일(예: `.scratch/`)이 있음. 지우거나 저장소 밖으로 옮김 |
| `demo:audit:check` 차이 | 샘플 기록을 손으로 고쳤음. `npm run demo:audit`로 다시 만들고 생성기를 고친다(손으로 고치지 않음) |
| 끝-끝 시험이 이전 서버에 붙음 | Playwright 설정이 `reuseExistingServer: false`라 매번 새로 빌드·실행한다. 4780을 쓰는 다른 프로세스를 끈다 |

## Assumptions & Open Questions

None.
