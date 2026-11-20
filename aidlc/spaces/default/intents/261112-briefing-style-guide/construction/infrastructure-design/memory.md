<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:16:00Z — [unit u30-shared-helpers] 종류가 library라 cicd-pipeline·traceability만 만들었다. CI 설정은 바꾸지 않고 지금 파이프라인 위에서 확인 단계만 정했다. 물을 것이 없어 질문 파일은 두지 않았다.
- 2026-11-13T01:10:00Z — [unit u32-anomalies] 로컬 전용이라 새 인프라는 없다. 스페이스마다 deferred-backlog 하나를 더 읽는 것과 main.ts 연결만 적었다. CI 작업 시간 제한은 이 단위에서 다뤘다. U37 Node 22가 30분 제한에 걸렸고, 이 단위가 시험을 더하기 때문이다.
- 2026-11-13T06:40:00Z — [unit u38-shared-components] 웹 부품만 고치는 단위라 서버·인프라 변화가 없다. 파이프라인의 새 판정은 세 가지다. 진입 측정 세 지점과 구간 규칙, 카드 높이 136px 멈춤 규칙, 소유 단위 한정 커버리지 실행이다. CI 설정은 바꾸지 않는다.
- 2026-11-14T09:15:00Z — [unit u46-empty-states] 웹 빈 상태만 바꾸는 단위라 인프라 변화가 없다. 파이프라인에는 세 가지를 더했다. 청크를 절반 시점에 재는 단계, 진입·청크 구간 규칙, 커밋 전 Node 22 측정이다. CI 설정은 바꾸지 않는다.
- 2026-11-15T09:10:00Z — [unit u39-screens-shell-dashboard] 화면만 바꾸는 단위라 인프라 변화가 없다. 새로 생기는 것은 브라우저 저장소 키 하나다. CI 설정은 그대로다(나눈 뒤 첫 화면 단위). CI 기준은 U33 푸시(실행 43687248812)로 정했다. verify의 Vitest Duration은 Node 22 1,031.1초·Node 24 946.7초다. e2e는 Node 22 16.5분·Node 24 11.5분이다. 푸시 전 어림 규칙은 작업마다 1분이다. 질문은 두지 않았다.
  - 검토는 READY였다(Minor 6). 판정 뒤 모두 반영했다.
    - 기준선 시험 수를 "2,906 통과 + 2 건너뜀"으로 적었다.
    - 1분 판정은 작업 총시간이 아니라 새 시험의 시간 합으로 한다(총시간이 실행마다 수 분씩 흔들림). verify의 1.6 배수는 근거가 없어 뺐고, NFR9.392의 불러오기 수를 11회·58초로 맞췄다.
    - 커밋 전에 `??` 목록도 대조한다. `coverage/`는 이미 무시되어 목록에서 뺐다.
    - 두 커밋은 한 번에 푸시한다(cancel-in-progress).
    - revert는 다음 단위가 U39 위에 쌓이기 전까지만 맞는다고 적었다.
- 2026-11-16T03:25:00Z — [unit u40-screens-intent-detail] 화면만 바꾸는 단위라 인프라 변화가 없다. 새로 생기는 것은 지연 청크 `gantt`와 화면 자리 하나(`intent.detail.leverage`)다. CI 설정은 그대로다. CI 기준은 U39 푸시(실행 43784589617)다. 파이프라인에 단계 둘을 더했다. 하나는 간트만 나눈 빌드로 진입 감소를 먼저 재는 단계, 다른 하나는 소유 단위 단독 실행 넷(U17·U9·U24·U18)이다. e2e는 `workers: 1`이라 명세를 나눠도 시간이 줄지 않는다. 그래서 1분을 넘으면 겹치는 확인을 화면 시험으로 옮긴다. 질문은 두지 않았다.
  - 검토는 READY였다(Major 2·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off).
    - (Major 1) traceability가 없는 "tests row"를 가리켰고 NFR 넷이 빠졌다. 그래서 cicd 2절에 시험 항목 행(열 가지)과 e2e 묶음별 axe 횟수를 직접 적고, 대상을 그 줄에 맞췄다.
    - (Major 2) 순수 `.ts` 시험은 server 프로젝트에 등록해야 돈다. 러너 등록 행을 두 프로젝트로 고쳤다.
    - Minor: 판정선은 Node 22·24 707,677B다. 머리 카드 기준선은 `.aidlc-scratch/` 일회용 명세로 잰다. 측정 1 전에 청크 항목을 먼저 더한다. 푸시 전 어림에 U39의 CI/로컬 비를 곱한다. e2e 합계의 겹침을 고쳐 약 49초다. `v0.4.0`이 마지막 수단임을 밝혔다. C59 색인 "여섯"과 yaml 줄을 넣었다. `demo:audit:check` 행을 더했다.
- 2026-11-15T05:40:00Z — [unit u33-briefing-thread] 바깥 호출과 AWS가 없는 단위다. 새 인프라는 앱 데이터 폴더의 `briefings/`(실제 모드에서만, U33 동안은 생기지 않음)와 e2e 두 번째 서버(4782)뿐이다. CI 설정은 바꾸지 않는다. CI 시간 기준은 U31 푸시(실행 43617951909)로 정했다. Node 22는 Vitest 612.9초·e2e 11.0분이고, Node 24는 986.3초·17.3분, 전체 36분 28초였다. 38분 규칙에 가까워서 CI 행에 굵게 적었다. 값은 `gh run view --log`에서 뽑았다. 질문은 두지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-13T01:10:00Z — [unit u32-anomalies] CI 제한 변경(30→45분)을 처음에는 작업 단위 커밋에 넣으려 했다. 검토(READY, Major 2·Minor 3)를 따라 따로 `CI fixes:` 커밋 `9514f8e`로 먼저 푸시했다. 그래서 U32를 되돌려도 제한은 그대로다. traceability에는 빠진 상위 5개를 더했다.
- 2026-11-13T06:40:00Z — [unit u38-shared-components] 검토는 READY였고 Minor 3건을 고쳤다. 묶음 행에 가운데 구간 동작과 한도를 적었다. 측정 2는 Node 26·22로 잰다. 푸시 뒤에 잰 CI 시간은 다음 단위 기록 커밋에 넣는다(푸시한 커밋은 고치지 않음). 1분 넘게 늘면 까닭을 적는다.
- 2026-11-14T09:15:00Z — [unit u46-empty-states] 검토는 READY였고 Minor 3건을 고쳤다. 묶음 단계에 세 구간을 옮겼다. 절반 측정에 '가까움' 기준(2,801~2,950B)과 Node 22 판정을 적었다. 청크가 넘쳤을 때 CI에 미치는 영향과 커밋 전 Node 22 측정을 적었다.
- 2026-11-14T15:00:00Z — [unit u31-read-robustness] 검토는 READY였고(Major 1·Minor 4) 판정 뒤 모두 반영했다.
  - (Major) 추적 파일에 상위 ID 12개를 더했다. NFR5.1·5.2·11.1은 지우려 했지만, 감지기가 NFR 설계 문서에서 그 이름을 읽어 상위 ID로 요구해 N/A 행으로 남겼다. N/A 행에는 "앞 인텐트의 경계 이름이고 이 단위의 요구가 아님"이라고 이유를 적었다.
  - CI 시간 비교는 두 구간으로 정했다. 기준은 U46 Vitest Duration 749.9초와 e2e 12.7분이다.
  - 기록 커밋 목록과 넣지 않는 파일을 적고, README 안내를 작업 단위 커밋에 넣었다.
  - sweep, 0700 좁히기, `large-files.broken-*`를 적고, 묶음 등록 단계를 더했다.
  - 작업 방식 어긋남: 추적 파일을 셸 `python3`로 고쳤다(파일 도구 대신).
- 2026-11-15T05:55:00Z — [unit u33-briefing-thread] 검토는 READY였다(Minor 5). 판정 뒤 모두 반영했다.
  - 4782 서버의 명령과 설정을 적었다. 데이터 폴더는 따로 쓰고, timeout은 60초다. 검토가 Playwright 1.64.1 코드로 차례 실행을 확인했다.
  - 새 명세는 `E2E_BRIEFING_PORT`로 만든 ORIGIN만 쓴다.
  - 커밋은 경로를 하나씩 지정해 만들고, `git diff --cached --name-only`로 대조한다. 넣지 않을 파일들이 추적도 무시도 안 되기 때문이다.
  - 푸시 전 CI 어림 규칙을 더했다. 어림이 37분을 넘으면 먼저 묻고, 판정은 두 Node 가운데 긴 쪽으로 한다.
  - perf 표기를 "8 → 9"로 고쳤다.
  - NFR 설계 LC15의 PATH_TARGETS "+3"을 "+5"로 고쳤다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T13:16:00Z — [unit u30-shared-helpers] 로컬에 Node 22가 없어 Node 22 측정은 `npx -y node@22 scripts/check-bundle.mjs`로 한다. 프로젝트 의존과 lockfile은 그대로다. 코드 계획에 명령으로 적어 승인받는다.
- 2026-11-13T01:10:00Z — [unit u32-anomalies] 작업을 나누지 않고 제한만 올렸다. 같은 `verify`를 그대로 돌린다는 팀 관행을 지키기 위해서다. 대가는 멈춘 실행을 15분 늦게 알아채는 것이다. 그래도 시험 단위 제한(Playwright 30초, Vitest 5초, webServer 180초)이 먼저 걸린다. 38분을 넘으면 다시 올리지 않고 작업 나누기를 요청자와 정한다.
- 2026-11-17T03:30:00Z — [unit u35-bedrock-client] CI 설정은 바꾸지 않는다. 새 의존 둘은 `npm ci`로 들어오고(새 패키지 27개), CI에는 AWS 자격 증명이 없다. 실제 SDK 시험은 요청 처리기 주입이라 네트워크가 필요 없다. 실제 Bedrock과의 호환은 Build and Test 수동 1회가 증명한다. AWS 쪽 준비는 요청자가 손으로 하고 README가 안내한다. 준비할 것은 IAM 세 부분 정책, 전용 프로필, 모델 접근, 호출 로깅 확인이다. IaC는 두지 않는다. 질문은 두지 않았다.
- 2026-11-17T16:00:00Z — [unit u43-space-status-glossary] CI 설정은 바꾸지 않는다. 새 경로 하나와 청크 하나(`glossary`)가 더해진다. U35의 "CI 없이 푸시"(C)는 그 단위에만 적용된다. 그래서 U43 커밋 전에 CI 상태를 다시 보고, 여전히 막혀 있으면 다시 묻는다.
- 2026-11-17T11:25:00Z — [unit u36-briefing-controls] AWS 자원·CI 설정 변경은 없다. 앱 데이터 폴더에 새 파일 둘이 생기고, 옛 코드는 둘 다 무시한다. 질문은 두지 않았다. 검토는 READY였다(Major 2·Minor 3). 모두 반영했다.
  - 둘째 e2e 서버는 명세 사이에 상태를 나눈다. 공용 도우미(`enableFakeBriefing`, `resetFakeBriefing`)를 쓴다. 동의 모달은 needs-renewal로 띄운다.
  - U32 명세의 켜는 링크 단언은 흉내 서버로 옮긴다.
  - 새 청크 설정 세 곳, README 다섯 곳, Bedrock 1회 준비 표를 더했다.
- 2026-11-18T13:05:00Z — [unit u42-screens-lists-settings] AWS 자원·서버·데이터 파일·CI 설정 변경은 없다. UI 단위다. 질문은 두지 않았다. 검토는 READY였다(Major 2·Minor 4). 모두 반영했다.
  - `vitest.config.ts` `include`에 U42 폴더 두 줄을 더한다. 빠지면 새 시험이 돌지 않아도 녹색이다.
  - 추적표에 NFR 다섯 개를 더했다. NFR2.423은 태그가 든 값을 글자로 그리는지 보는 시험이다.
  - `resetFakeBriefing`이 프로필도 되돌리면 U36 `renewal()`의 '다시 동의 필요 — 모델'이 깨진다. 그래서 그 PUT에 `profileName: E2E_PROFILE`을 더한다. 단언은 그대로다.
  - 통제 청크 불러오기 실패를 `page.route`로 막는 e2e 장면 하나를 더한다(axe, [다시 시도] 키보드).
  - 첫 서버를 쓰는 장면은 데모·한국어·밝은 테마로 정리한다. 넘침 때 옮길 목록은 PD-2에 맞췄다.
- 2026-11-19T10:00:00Z — [unit u44-org-briefing] AWS 자원·CI 설정 변경은 없다. 질문은 두지 않았다. 검토는 READY였다(Major 2·Minor 4). 모두 반영했다.
  - U33 단독 실행에서 `fact-pack.ts`·`fact-drafts.ts`가 95%를 지키게, org만 지나는 줄을 10줄 이하로 둔다.
  - 추적표에 NFR ID 15개를 더했다. 동시 POST·되돌리기 고정 사본의 판정 줄도 적었다.
  - 첫 서버 e2e는 읽기만 한다. U44 뒤 명세 여섯으로 상태가 새기 때문이다.
  - 움직이는 대시보드 시험 파일 이름을 적었다. 순서는 새 명세가 단언한다.
  - 순수 시험은 server `.ts`에 둔다. 웹 ESLint 블록은 새로 만들지 않는다.
- 2026-11-19T17:10:00Z — [unit u45-briefing-export-diff] AWS 자원·서버 경로·CI 설정 변경은 없다. 질문은 두지 않았다. 검토는 READY였다(Major 1·Minor 4). 모두 반영했다.
  - 같은 데모 데이터로는 묶음 해시가 같아 실제 차이를 만들 수 없다(`decide()`, BR453.1). 서버에 시험 전용 길을 만들지 않고, 차이 카드와 최악 크기 답은 `page.route`로 만든다. NFR 설계 PD-4·관측 설계·LC 시험 줄에 변경 줄을 달았다.
  - 지어낸 답은 `answers.ts` 두 함수이고 반환 형을 C50 `BriefingState`로 선언해 타입 검사가 모양을 막는다. 차이 카드 axe 두 테마를 더했다.
  - 추적표에 빠진 NFR ID 10개를 더했다(검토는 11개라 했으나 세어 보니 10개).
  - 보고 화면을 여는 기존 명세 일곱을 적었다. 빈 기간에는 절도 Markdown 절도 없다(PD-3 변경 줄).
  - Node 22·24는 `npx -y node@22`·`node@24`로 잰다. 둘째 서버 조직 브리핑 준비는 GET → POST → done 기다림 도우미다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:18:00Z — [unit u30-shared-helpers] 검토(READY, Minor 3)를 코드 계획으로 넘긴다. (R-01) NFR2.303의 근거는 린트가 아니라 정적 시험 S6(`npm test`)이다. (R-02) 기준선은 `grep -o 'expect(' <파일> | wc -l`로 센다. 대상 시험 파일 목록은 코드 계획에 둔다. 센 표는 코드를 고치기 전에 코드 계획에 적는다. e2e 161개는 이번 기준선에서 다시 잰다. (R-03) 되돌리기는 그 단위의 `CI fixes:` 커밋도 함께 하고, 기록의 상태 표시도 고친다. "후" 측정 전에 `npm run build`를 한다. Node 22 재측정은 근삿값이고 판정은 CI 숫자다.
- 2026-11-13T00:55:00Z — [unit u37-style-foundation] 검토(READY, Minor 4)를 코드 계획으로 넘긴다.
  - (1) `decision-graph`의 vite 청크 그룹과 `CHART_CHUNKS` 등록(시작 한도 30,720B)은 "그래프 분리 측정"보다 먼저, 또는 같은 단계에서 한다. 그래야 경로 바이트와 정적 도달 검사가 그 시점에 돈다.
  - (2) 단계 표에 `demo:audit:check` 행(바뀌지 않음 확인)을 넣는다.
  - (3) 판정 기준을 숫자로 적는다.
    - 대비·ΔE 지표는 색 시험이 고정하는 숫자로 적는다.
    - 진입 알림은 "Node 22 실측 > 709,393B면 기록, > 709,610B면 멈추고 묻는다"로 적는다.
    - CI 실패는 GitHub 기본 알림에 기대고, 실제 확인은 `gh run watch`로 한다.
  - (4) 공유 자원에 다음을 더해 적는다. 진입 몫, 공용 설정 파일(`CHART_CHUNKS`·`ENTRY_FORBIDDEN_TEXTS`·`PATH_TARGETS`), `decision-graph` 한도를 조이는 단위(U40, 실측 뒤)다. "두 파일"은 `semantic-colors.css`·`theme-values.ts`라고 이름으로 적는다.
- 2026-11-13T01:10:00Z — [unit u32-anomalies] U32 첫 푸시 뒤 `gh run view --log`로 verify 구간별 시간을 나눠 deferred-backlog에 올린다. 21분이 28분으로 늘어난 원인을 찾기 위해서다. team.md Testing Posture의 "perf 6파일"은 인텐트 끝 learnings에서 7로 고친다.
