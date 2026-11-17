# 전달 파이프라인 — U35 u35-bedrock-client

> 입력:
> - 이 단위 NFR 설계(`construction/u35-bedrock-client/nfr-design/` 아래)
>   - `performance-design.md`: 진입 판정선 +300B, 새 청크 `briefing-settings` 4,096B, 서버 전용 표지
>   - `security-design.md`: SD-1 의존, SD-8 시험과 차단 도우미
>   - `logical-components.md`: LC-16 도구 변경, PATH_TARGETS 73 → 81
> - `inception/domain-design/components.md`, `functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e 두 작업, Node 22·24, 각 45분 제한, `npm ci`, `npm audit --audit-level=high`
>   - `vitest.config.ts`: perf 프로젝트 10파일, PATH_TARGETS 73
>   - `scripts/check-bundle.mjs`: 진입 한도 709,610B
> - 최근 CI 기준: U41 실행 43852712226
>   - verify: Node 22 21분 42초, Node 24 15분 2초
>   - e2e: Node 22 19분 43초, Node 24 15분 27초
>   - U34 실행 43884964850은 결제 문제로 시작하지 못했다. U35 커밋 전에 다시 돌린다.
>
> **CI 설정 파일은 바꾸지 않는다.** 새 의존은 `npm ci`로 들어간다. CI에는 AWS 자격 증명을 두지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다(lint·typecheck·demo:audit:check·test·test:e2e·check:bundle).
2. 진입·청크를 다시 잰다: `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs`.
3. **커밋 전에 U34 CI를 확인한다.** 앞서 정한 방식이고, 2절 'U34 CI 재실행' 줄이 판정 기준이다.
   - 먼저 요청자에게 GitHub 결제를 고쳤는지 묻는다.
   - 고쳤으면 `gh run rerun 43884964850`으로 다시 돌리고 `gh run watch 43884964850 --exit-status`로 끝까지 기다린다.
   - 기다리는 동안 푸시하지 않는다. `ci.yml`이 `cancel-in-progress`라서 푸시하면 재실행이 취소된다.
4. `main`에 작업 단위 커밋과 기록 커밋을 만든다. 두 커밋을 한 번에 `origin`에 푸시한다.
5. GitHub Actions 다섯 작업이 녹색이어야 한다. verify 둘, e2e 둘, 의존 검사 하나다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 고치기 전, 바뀌지 않은 트리에서 `npm run build` + check-bundle(Node 26·22·24) | 진입 숫자(지금 704,747B, Node 22·24)와 `briefing` 청크 숫자(지금 8,258B)를 적는다 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 의존 설치 | `npm install @aws-sdk/client-bedrock-runtime@^3.1170.0 @aws-sdk/credential-provider-ini@^3.973.30` | 네 가지를 확인한다. (1) 새 패키지 수(기대 27개) (2) `npm ls @aws-sdk/credential-provider-ini`가 한 판인지(Q2 A) (3) `npm audit --audit-level=high` 0건 (4) moderate 이하 개수·이름(지금 9건). `package.json`의 표기는 `^`다. `package-lock.json`을 함께 커밋한다 | 새 패키지가 기대보다 많이 늘거나 공급자가 두 판이면 멈추고 묻는다. high 이상이 1건이라도 있으면 멈춘다 |
| SDK 읽기 | 설치된 `node_modules/@aws-sdk/client-bedrock-runtime/dist-cjs` | SD-2 (가) `httpAuthSchemeProvider` 모양, SD-5 오류 이름, 서버 전용 표지 두 글자(성능 설계 5절). 파일·줄을 코드 요약에 적는다 | 표지가 없으면 다른 글자를 고른다. 고르는 기준은 넷이다. (1) 그 패키지 dist의 문자열 상수다(식별자 이름이 아님). (2) 12자 이상이다. (3) 지금 웹 빌드에 0건이다. (4) 우리 문구 파일(`*-messages.ts`)과 README에 없다. 고른 글자와 근거 파일·줄을 적는다(검토 Minor) |
| 린트·형식 | `npm run lint` | 다섯 가지를 본다. `BEDROCK_MODULES` + 공급자 패키지, `bedrock-client.ts` 정적 가져오기 금지, web-u2 → 문 파일만, `BRIEFING_PURE_FILES` + 넷, 경계 메시지 수. 메시지 수는 지금 52이고, 바뀌면 수와 이유를 적는다. 경계 시험이 다른 파일의 가져오기를 막는지 본다 | 고친다 |
| 타입 | `npm run typecheck` | `BriefingLog` 새 필드, `BriefingView.estimatedCostCents`, 캐시 코덱 v2 | 고친다 |
| 시험+커버리지 | `npm test` | 줄 80% 이상, PATH_TARGETS 81곳 각 95%. 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`)도 81로 고친다. 차단 도우미 시험, 실제 SDK 시험(성공·실패 경로, 처리기 주입), U33·U34 시험 녹색. 기대값만 바뀐 곳은 이동표에 적는다 | 시험을 약하게 하지 않는다. 원인을 고친다 |
| perf | perf 프로젝트 | 10파일 그대로, U33 브리핑 한도 녹색 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 새 명세는 세 가지다. (1) 설정 브리핑 부분: 입력란 셋, `default` 거절 문구, 저장, axe 두 테마 (2) 카드 머리 비용·이름 (3) `credentials` 안내의 설정 링크. (2)·(3)은 가짜 경로나 `page.route` 가짜 응답으로 띄운다. 콘솔 오류 감시가 필요하면 `channel: 'chromium'`을 쓴다 | 고친다 |
| 묶음 | `check:bundle` + Node 22·24 재측정 | **진입:** 기준선 + 300B 이하다. 판정은 CI 숫자(Node 22·24)로 한다. 기준선이 지금 값 704,747B이면 판정선은 705,047B다. 도구의 한도(`ENTRY_GZIP_LIMIT` 709,610B)는 바꾸지 않는다. 그래서 판정선은 사람이 숫자로 대조하고, 코드 요약에 두 숫자를 적는다(검토 Minor). **청크:** `briefing`은 16,384B, `briefing-settings`는 4,096B 이하다. **표지:** `SERVER_ONLY_TEXTS`가 모든 JS에서 0건이다 | 줄이는 순서(성능 설계 5절)를 따르고, 그래도 넘으면 묻는다 |
| 문서 | `tests/u35-bedrock-client/server/readme-bedrock.test.ts`(`npm test` 안) | `bedrock:InvokeModel` 세 부분 정책, 전용 프로필, 기본 프로필 금지, ARN 12자리 0건, `"Resource": "*"` 0건 | 고친다 |
| 계정 번호 막기 | `.gitignore` + `tests/u35-bedrock-client/server/no-account-ids.test.ts`(`npm test` 안) | (1) `.gitignore`에 세 줄을 더한다. `.aidlc-scratch/`, `.DS_Store`, 참고 자료 파일 경로 `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`다. 참고 자료 파일은 요청자의 것이라 내용은 고치지 않는다. 그 대신 실수로 `git add`되지 않게 막는다. 이 줄은 코드 계획 승인 때 요청자에게 보인다. (2) 시험이 `git ls-files`로 추적 중인 글 파일을 모두 읽는다. 대상은 텍스트 파일이고, `package-lock.json`과 이진 파일은 뺀다. 두 꼴이 0건이어야 한다. 하나는 12자리 계정 번호가 든 ARN 꼴(`arn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:[0-9]{12}:`), 다른 하나는 `account`·`Account`·`계정` 뒤 12자 안의 12자리 숫자다(검토 Major 1) | 걸린 파일에서 번호를 지우거나 자리 표시로 바꾼다. 요청자의 파일이면 묻는다 |
| U34 CI 재실행 | `gh run rerun 43884964850`, `gh run watch 43884964850 --exit-status` | U35 커밋 전에 다섯 작업이 녹색이다 | 결제를 아직 못 고쳤으면 U35를 커밋하지 않고 기다린다. 요청자에게 알리고 다음 단위 설계는 계속할 수 있다. 빨간색이면 `CI fixes: ...` 커밋으로 먼저 고친다. 그 커밋을 푸시해 녹색을 본 뒤에 U35를 커밋한다 |

## 3. CI 시간 어림

- 새 시험은 약 15~20파일이고, 대부분 순수·서버 시험이다. e2e 명세 셋은 약 30~40초다.
- verify는 약 +1분, e2e는 약 +1분으로 어림한다. 45분 제한 안이다.
- Linux CI 글꼴은 설정 화면 안내 줄의 줄바꿈을 바꿀 수 있다(U40 선례). 높이·줄 수는 단언하지 않는다.

## 4. 바깥 호출과 비밀

- CI 작업에는 AWS 자격 증명도, 환경 변수 `AWS_*`도 없다(지금 그대로).
- 시험은 차단 도우미와 주입으로 바깥을 막는다(SD-8). 실제 SDK 시험의 키는 시험 안에서 지어낸 값이다.
- 실제 사내 데이터, 계정 번호, 실제 프로필 이름은 저장소에 넣지 않는다. 다음 셋은 커밋하지 않는다. 기억에만 기대지 않고 `.gitignore`로 막는다(2절 '계정 번호 막기').
  - `.aidlc-scratch/`(측정 스크립트, lock 해석 폴더)
  - 참고 자료 파일 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 번호 포함)
  - `.DS_Store`
- 그 밖의 파일에 계정 번호가 들어오는 것은 `no-account-ids.test.ts`가 로컬 verify와 CI에서 잡는다.
- 커밋 때마다 스테이지한 파일 이름 목록(`git diff --cached --name-only`)을 확인한다. 지금 커밋 절차 그대로다.
- 실제 Bedrock 호출은 Build and Test의 수동 1회뿐이다. U36이 실제 모드를 켠 뒤, 요청자가 그 자리에서 승인해야 한다.
