# 빌드 안내 — AIDLC Atlas (가치 파생 지표 + 화면 다듬기 인텐트)

> 입력: `package.json`(scripts, engines), U22~U28 `code-generation/code-summary.md`, U22~U28 `infrastructure-design`(전부 건너뜀 — 로컬 실행, `127.0.0.1`, 새 인프라 없음), 지난 인텐트 `261107-screen-plugins/construction/build-and-test/build-instructions.md`, `README.md`, `scripts/check-bundle.mjs`.

이 인텐트는 빌드 방법을 바꾸지 않았다. 새 실행 의존은 0개다(`package.json`·`package-lock.json` 무변경 — U22~U28 전부, U29는 미룸). `vite.config.ts`에 지연 조각 그룹 셋이 더해졌다: `value-insights`(U24), `delta-chip`(U25), `empty-states`(U28). 새 서버 경로(`/value/insights`, `/value/baseline` GET·PUT — U23)와 화면은 같은 `npm run build` 결과에 들어간다.

## 준비

| 항목 | 값 |
|---|---|
| Node.js | 22 이상(`package.json` engines). CI는 Node 22·24. 이 단계는 로컬 Node 26에서도 확인했다. **묶음 크기는 Node 버전에 따라 다르게 재진다**(아래 "묶음 크기 검사") |
| 패키지 설치 | `npm ci` (`package-lock.json` 그대로) |
| 브라우저(끝-끝 시험용) | `npx playwright install --with-deps chromium` (처음 한 번). 콘솔 감시가 필요한 끝-끝(U14·U21·U24~U28)은 설치된 Chromium의 새 headless(`channel: 'chromium'`)로 돈다 |
| 네트워크 | 설치와 `npm run audit`에만 필요. 앱과 시험은 바깥에 연결하지 않는다 |

## 환경 설정

설정 파일 없이 바로 뜬다. 지난 인텐트와 같은 선택 변수다.

| 변수 | 뜻 | 기본 |
|---|---|---|
| `ATLAS_PORT` | 서버 포트(`127.0.0.1`에만 바인딩 — team.md Deployment) | 4780 |
| `ATLAS_DATA_DIR` | 설정·캐시 폴더(U23 기준선 설정 파일도 여기 — 출처 폴더에는 쓰지 않는다) | OS 기본 |
| `ATLAS_DEMO_SELF` | `off`면 저장소 자신을 데모 출처로 넣지 않음(시험이 씀) | on |

## 빌드와 실행

| 무엇 | 명령 |
|---|---|
| 빌드 + 실행 | `npm start` (= `npm run build && npm run serve`) |
| 빌드만 | `npm run build` |
| 묶음 크기 검사 | `node scripts/check-bundle.mjs` — 진입 709,610B 한도, 지연 조각 경로 한도(`cost-charts`·`report-charts`·`explorer-panel`·`governance-plugins`·`plugin-spread`·`value-insights`·`delta-chip`·`empty-states`), `markdown`·`report-export` 한도, 지연 조각이 진입에서 정적으로 닿지 않음 |
| 전체 검증 | `npm run verify` (lint·형식, 타입 검사, 샘플 감사 검사, 시험+커버리지, 끝-끝, 묶음 검사) |

### 묶음 크기 검사 — Node 버전 차이 (이번 인텐트에서 찾음)

`check-bundle.mjs`는 `node:zlib`의 `gzipSync(level 9)`로 잰다. 같은 빌드 파일도 **로컬 Node 26이 CI의 Node 22·24보다 약 570~590B 작게** 잰다. 실측: U25 커밋에서 로컬 708,281B / CI 708,868B, U28 커밋에서 로컬 709,233B / CI 709,804B. 한도를 판정하는 것은 CI(Node 22·24)다. 그래서 진입 몫을 정할 때는 CI 숫자를 쓰거나, 로컬 숫자에 약 600B를 더해 본다. 로컬에서 CI와 같은 숫자를 보려면 Node 22나 24로 `node scripts/check-bundle.mjs`를 돌린다.

## 되돌리기

직전 `main` 커밋 또는 직전 태그(`v0.3.0`)를 체크아웃해 같은 명령으로 띄운다. 데이터 이행은 없다. 이번 인텐트의 값은 스냅샷 파생이고, 하나 더해진 저장값인 U23 기준선 설정 파일은 앱 데이터 폴더에 있는 선택 파일이다. 그래서 옛 버전은 이 파일을 그냥 읽지 않는다(양방향 안전).

## Assumptions & Open Questions

- 없음.
