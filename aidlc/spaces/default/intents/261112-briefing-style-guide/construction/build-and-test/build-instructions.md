# 빌드 안내 — AIDLC Atlas (특이점·브리핑·스타일 가이드 인텐트)

> 입력: `package.json`(scripts, engines), U30~U46 `code-generation/code-summary.md`, U30~U46 `infrastructure-design/infrastructure-specification.md`(새 AWS 자원 없음, 로컬 실행, `127.0.0.1`), 지난 인텐트 `261109-value-metrics/construction/build-and-test/build-instructions.md`, `README.md`(브리핑(Bedrock) 절), `scripts/check-bundle.mjs`, `vite.config.ts`.

빌드 방법은 바뀌지 않았다. **새 실행 의존은 U35의 서버 전용 Bedrock 클라이언트 둘**이다(`@aws-sdk/client-bedrock-runtime`, `@aws-sdk/credential-provider-ini`, 요청자 U35 NFR Q2 A). 둘 다 `src/server/u11-briefing/briefing/bedrock-client.ts` 한 곳에서만 가져오고(ESLint 경계), 진입 묶음에 들지 않는다(`SERVER_ONLY_TEXTS` 검사). `vite.config.ts`에는 지연 청크 그룹이 더해졌다: `anomalies`(U32), `briefing`(U33), `read-settings`(U31), `decision-graph`(U37), `briefing-settings`(U35), `briefing-controls`(U36), `glossary`(U43), `briefing-report`(U45).

## 준비

| 항목 | 값 |
|---|---|
| Node.js | 22 이상(`package.json` engines). CI는 Node 22·24다. 이 단계는 로컬 Node 26에서 돌렸고, 묶음은 `npx -y node@22`·`npx -y node@24`로도 쟀다 |
| 패키지 설치 | `npm ci`(`package-lock.json` 그대로) |
| 브라우저(끝-끝) | `npx playwright install --with-deps chromium`(처음 한 번). 콘솔 감시가 필요한 명세는 `channel: 'chromium'`으로 돈다 |
| 네트워크 | 설치와 `npm run audit`에만 필요하다. 앱·시험은 바깥에 연결하지 않는다. 실제 모드 브리핑만 Amazon Bedrock을 부른다(기본 꺼짐, 동의 화면, 서버에서만) |
| 잠자기 | 끝-끝은 약 8분 걸린다. 도는 동안 컴퓨터가 잠들면 시험마다 30s 제한에 걸린다. 길게 돌릴 때는 `caffeinate -i npm run test:e2e`(macOS)처럼 잠자기를 막는다(이 단계 재실행에서 한 번 겪음) |

## 환경 설정

설정 파일 없이 바로 뜬다.

| 변수 | 뜻 | 기본 |
|---|---|---|
| `ATLAS_PORT` | 서버 포트(`127.0.0.1`에만 바인딩 — team.md Deployment) | 4780 |
| `ATLAS_DATA_DIR` | 설정·캐시 폴더. **저장소 밖이어야 한다**(서버가 저장소 안이면 시작을 거부함). 브리핑 캐시·동의 기록·생성 횟수 장부도 여기에 있다 | OS 기본 |
| `ATLAS_DEMO_SELF` | `off`면 저장소 자신을 데모 출처로 넣지 않음(시험이 씀) | on |
| `ATLAS_E2E_FAKE_BRIEFING` | 시험 전용. 샘플 데이터에서 실제 모드 브리핑 통제를 가짜 모델로 흉내 낸다(실제 모드에서는 무시) | 꺼짐 |

**실제 모드 브리핑(Bedrock)을 쓸 때**: README "브리핑(Bedrock)" 절대로 `bedrock:InvokeModel`만 가진 전용 프로필을 `~/.aws/config`에 만들고, 설정 > 브리핑에 그 프로필 이름·리전·모델을 넣는다. 관리자 권한인 `default` 프로필은 설정이 거부한다. 앱 설정에는 프로필 이름만 저장되고 키 값은 저장되지 않는다.

## 빌드와 실행

| 무엇 | 명령 |
|---|---|
| 빌드 + 실행 | `npm start`(= `npm run build && npm run serve`) |
| 빌드만 | `npm run build`(바뀐 것이 없으면 `build: up to date, skipped`) |
| 묶음 크기 검사 | `node scripts/check-bundle.mjs` — 진입 709,610B 한도, 지연 청크 경로 한도, 금지 청크 단언(`briefing-report` 경로에 `briefing`·`anomalies` 없음), 진입 금지·서버 전용 글자 |
| CI와 같은 묶음 숫자 | `npm run build` 뒤 `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs` |
| 전체 검증 | `npm run verify`(lint·형식, 타입 검사, 샘플 감사 검사, 시험+커버리지, 끝-끝, 묶음 검사) |
| 의존 보안 | `npm run audit`(`npm audit --audit-level=high`) |

### 묶음 크기 — Node 버전 차이

`check-bundle.mjs`는 `gzipSync(level 9)`로 잰다. 같은 빌드도 로컬 Node 26이 Node 22·24보다 작게 잰다. 이 인텐트 끝 실측은 진입 Node 26 704,461B / Node 22·24 705,371B(차이 910B)다. 판정은 CI 숫자(Node 22·24)로 한다(team.md Testing Posture). 이 인텐트 끝 진입 여유는 도구 한도까지 4,239B, U45 판정선까지 102B다(deferred-backlog "진입 묶음 여유").

### 확인용 캡처 서버 (이 단계에서 쓴 방법)

스타일 가이드 6장의 전/후 캡처는 샘플 모드 서버를 따로 띄워 찍었다. 앱 데이터 폴더는 저장소 밖 임시 폴더다.

- 후: `ATLAS_DATA_DIR="$TMPDIR/aidlc-atlas-bt-capture-data" ATLAS_DEMO_SELF=off ATLAS_PORT=4790 npm run serve`
- 전(`v0.4.0`): 무시 폴더에 `git worktree add --detach .aidlc-scratch/v040 v0.4.0`, 그 안에서 빌드해 4791번으로 띄웠다. 캡처 뒤 `git worktree remove`로 지웠다. **worktree를 남겨 두면 `npm run lint`(`eslint .`)가 그 빌드 결과를 읽어 실패한다**(이 단계에서 한 번 겪음).
- 모달: 위와 같고 `ATLAS_E2E_FAKE_BRIEFING=1`을 더해 4792번으로 띄웠다(가짜 모델, 지어낸 프로필 이름).

## 되돌리기

직전 태그 `v0.4.0`이나 직전 `main` 커밋을 체크아웃하고, **`npm ci`를 다시 돌린 뒤** 같은 명령으로 띄운다(`package-lock.json`에 Bedrock 클라이언트가 더해졌기 때문). 앱 데이터 폴더에 새로 생긴 것(브리핑 캐시 `briefings/`, 설정 섹션 `briefing`·`briefing-controls`·`briefing-usage`, 읽기 캐시)은 옛 버전이 읽지 않는다. 그래서 앞뒤 어느 쪽으로도 안전하다. 이 인텐트 안에서 판끼리 되돌릴 때의 세부는 각 단위 인프라 설계 "되돌리기"에 있다(예: U36 판은 조직 캐시 파일만 형식 오류로 지움 — U44).

## Assumptions & Open Questions

- 없음.
