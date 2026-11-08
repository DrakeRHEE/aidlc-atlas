# 빌드 안내 — AIDLC Atlas (화면·플러그인 인텐트)

> 입력: `package.json`(scripts, engines), U15~U21 `infrastructure-design/infrastructure-specification.md`(로컬 실행, `127.0.0.1`, 새 인프라 없음), U15~U21 `code-generation/code-summary.md`, 지난 인텐트 `261104-value-visualization/construction/build-and-test/build-instructions.md`, `README.md`.

이 인텐트는 빌드 방법을 바꾸지 않았다(새 실행 의존 0개 — `package.json`·`package-lock.json` 무변경). `vite.config.ts`에 지연 조각 그룹 셋(`explorer-panel`은 지난 인텐트, 이번에 `governance-plugins`·`plugin-spread`)이 더해졌고, 새 서버 경로(`/aidlc-plugins`, `/analytics/plugin-spread`)와 화면은 같은 `npm run build` 결과에 들어간다.

## 준비

| 항목 | 값 |
|---|---|
| Node.js | 22 이상(`package.json` engines). 이 단계는 로컬 Node 26에서 확인했다. CI는 Node 22·24 |
| 패키지 설치 | `npm ci` (`package-lock.json` 그대로) |
| 브라우저(끝-끝 시험용) | `npx playwright install --with-deps chromium` (처음 한 번). U14·U21 끝-끝은 설치된 Chromium의 새 headless(`channel: 'chromium'`)로 돈다 — 파비콘 요청·콘솔까지 실제 탭처럼 보기 위함 |
| 네트워크 | 설치와 `npm run audit`에만 필요. 앱과 시험은 바깥에 연결하지 않는다 |

## 환경 설정

설정 파일 없이 바로 뜬다. 지난 인텐트와 같은 선택 변수다.

| 변수 | 뜻 | 기본 |
|---|---|---|
| `ATLAS_PORT` | 서버 포트(`127.0.0.1`에만 바인딩 — team.md Deployment) | 4780 |
| `ATLAS_DATA_DIR` | 설정·캐시 폴더 | OS 기본 |
| `ATLAS_DEMO_SELF` | `off`면 저장소 자신을 데모 출처로 넣지 않음(시험이 씀) | on |

## 빌드와 실행

| 무엇 | 명령 |
|---|---|
| 빌드 + 실행 | `npm start` (= `npm run build && npm run serve`) |
| 빌드만 | `npm run build` |
| 묶음 크기 검사 | `node scripts/check-bundle.mjs` — 진입 709,610B 한도와 지연 조각 네 경로(`cost-charts`·`report-charts`·`explorer-panel`·`governance-plugins`) + `markdown`·`report-export`·`plugin-spread` 한도, 지연 조각이 진입에서 정적으로 닿지 않음 |
| 전체 검증 | `npm run verify` (lint·형식, 타입 검사, 샘플 감사 검사, 시험+커버리지, 끝-끝, 묶음 검사) |

## 되돌리기

직전 `main` 커밋 또는 직전 태그(`v0.2.0`)를 체크아웃해 같은 명령으로 띄운다. 데이터 이행 없음 — 이번 인텐트의 값은 전부 스냅샷 파생이라 옛 버전에서 그냥 사라진다(양방향 안전).

## Assumptions & Open Questions

- 없음.
