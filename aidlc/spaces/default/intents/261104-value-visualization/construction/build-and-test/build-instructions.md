# 빌드 안내 — AIDLC Atlas (가치 시각화 인텐트)

> 입력: `package.json`(scripts, engines), U9~U14 `infrastructure-design/infrastructure-specification.md`(로컬 실행, `127.0.0.1`, 새 인프라 없음), U9~U14 `code-generation/code-summary.md`, 지난 인텐트 `261029-org-aidlc-dashboard/construction/build-and-test/build-instructions.md`, `README.md`.

이 인텐트는 빌드 방법을 바꾸지 않았다(새 실행 의존 0개, `vite.config.ts`에 지연 조각 그룹만 더함). 새 서버 경로와 화면은 같은 `npm run build` 결과에 들어간다.

## 준비

| 항목 | 값 |
|---|---|
| Node.js | 22 이상(`package.json` engines). 이 단계는 Node 26.13.0에서 확인했다. CI는 Node 22·24 |
| 패키지 설치 | `npm ci` (`package-lock.json` 그대로 — 이 인텐트에서 바뀌지 않음) |
| 브라우저(끝-끝 시험용) | `npx playwright install --with-deps chromium` (처음 한 번). U14 끝-끝은 설치된 Chromium의 새 headless(`channel: 'chromium'`)로 돈다 — 파비콘 요청까지 실제 탭처럼 보기 위함 |
| 네트워크 | 설치와 `npm run audit`에만 필요. 앱과 시험은 바깥에 연결하지 않는다 |

## 환경 설정

설정 파일 없이 바로 뜬다. 지난 인텐트와 같은 선택 변수만 있다.

| 변수 | 뜻 | 기본 |
|---|---|---|
| `ATLAS_PORT` | 서버 포트(`127.0.0.1`에만 바인딩) | 4780 |
| `ATLAS_DEMO_SELF` | `off`면 샘플 모드에 이 저장소 자신의 기록을 넣지 않음 | 켜짐(시험·끝-끝은 `off`) |
| `ATLAS_LOG_LEVEL` | 서버 로그 수준 | info |
| `ATLAS_DEV` | `1`이면 Vite 개발 서버 출처도 허용 | 꺼짐 |

비밀 값은 코드·저장소에 없다.

## 빌드

```bash
npm ci
npm run build      # node scripts/build.mjs: 서버(tsc) + 화면(Vite) → dist/ (지연 조각 markdown·report-export·cost-charts·report-charts, 해시 이름 파비콘)
npm run serve      # dist/server/main.js 실행, http://127.0.0.1:4780
npm start          # build + serve
```

## 빌드 확인

```bash
npm run lint             # ESLint + Prettier (단위 경계·시계 금지·React 금지 경로 블록 포함)
npm run typecheck        # 서버·화면·시험 tsconfig 셋
npm run demo:audit:check # 샘플 기록이 생성기 결과와 같음
npm run check:bundle     # 진입 묶음 한도(709,610B), 지연 조각 정적 도달 금지, 차트 조각 경로 한도
npm run verify           # 위 전부 + 단위·통합 시험(커버리지 80%·경로 기준 스물) + 끝-끝 시험
npm run audit            # 의존 취약점(높음 이상 0), 네트워크 필요
```

## 자주 생기는 문제

| 증상 | 원인·해결 |
|---|---|
| `포트 4780이 사용 중입니다` | 다른 앱(예: 이미 띄운 Atlas)이 쓰는 중. `ATLAS_PORT=4790 npm start`. 끝-끝 시험은 4781을 쓴다 |
| 끝-끝 시험이 브라우저를 못 찾음 | `npx playwright install --with-deps chromium` |
| 부하가 큰 컴퓨터에서 U2 성능·메모리 시험의 정리 단계나 U9 규모 시험의 준비 단계가 시간 초과 | 보안 에이전트가 파일 삭제·읽기를 느리게 함. U13에서 정리 60초·준비 읽기 120초를 줌(확인 내용·한도는 그대로). 그래도 넘으면 부하가 줄었을 때 다시 돌린다 |
| `prettier --check .`가 모르는 파일에서 실패 | 저장소 안에 커밋 안 된 작업 파일이 있음. 지우거나 저장소 밖으로 옮김 |
| `check:bundle` 진입 한도 초과 | 남은 여유는 약 1.8KB. 새 문구·부품은 화면 지연 조각 쪽으로(U13·U14 방식). 한도는 늘리지 않는다 |

## Assumptions & Open Questions

None.
