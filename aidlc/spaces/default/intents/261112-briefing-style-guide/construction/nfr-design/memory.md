<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:12:00Z — [unit u30-shared-helpers] 종류가 library라 security-design·logical-components·traceability만 만들었다. 성능(NFR1.301)·묶음(NFR8.301)·시험(NFR6.301·9.301) 설계는 logical-components 3~5절에 함께 적었다. 물을 것이 없어 질문 파일은 두지 않았다.
- 2026-11-13T00:40:00Z — [unit u37-style-foundation] 의사결정 그래프 지연 분리를 "넘치면 하는 대응"이 아니라 이 단위의 확정 작업으로 정했다. 진입 추정이 목표를 넘고, 뒤 단위도 진입 몫이 필요하다. 전달 계획 Q2 A가 허락한 방법이다.
- 2026-11-13T01:05:00Z — [unit u32-anomalies] 서비스 시도 본문은 U23 `insights()`를, 목록 넣기 조건은 U8 `rememberChart`를, 크기를 정한 읽기는 `plugins.ts` `readLimitedJson`을, 지연 문구는 U24 `part-messages.ts`를 그대로 따랐다. 질문은 두지 않았다.
- 2026-11-13T06:30:00Z — [unit u38-shared-components] 엷은 판 대비를 이 단계에서 계산했다. 라이트의 초록 계열 넷(4.45)과 진행 중 파랑(4.22)이 기준에 못 미쳐, 판 글자를 Green700 `#176702`(6.16)와 Blue1700 `#015b9d`(5.96)로 정했다. 둘 다 이미 theme-values.ts에 있는 Cloudscape 차트 색이다. 최솟값은 라이트 4.82, 다크 5.05다.
- 2026-11-14T09:10:00Z — [unit u46-empty-states] 진입 몫은 진입 화면 호출 15곳뿐이다(약 600~900B). 자리 표와 문구는 지연 청크에 있다. `empty-states` 청크는 다 넣으면 약 3.7~4.0KB로 한도 4,096B에 아주 가깝다. 그래서 절반 시점에 재고, 줄이는 방법 셋과 요청자에게 물을 선택지 둘(한도 조정, 청크 나누기)을 미리 적었다.
- 2026-11-14T14:20:00Z — [unit u31-read-robustness] 캐시 파일 입출력을 `app-settings/read-cache.ts`에 두었다. 지금 경계 NFR5.2는 쓰기 가능한 fs 함수를 app-settings·source-registry/git만 가져오게 한다. 경계를 고치는 대신 이 경계를 따랐다. 형식·검증은 순수 `reread/cache-codec.ts`에 두었다. 실측(이 저장소, Node 26)은 다음과 같다. 캐시 크기는 원본 감사 파일의 1.04배다. 64 MiB JSON은 parse 97ms, stringify 60ms다. 1초 한도에 여유가 크다. 잰 스크립트는 git이 무시하는 `coverage/u31-measure/`에 두었다. 질문은 두지 않았다.
- 2026-11-14T14:45:00Z — [unit u31-read-robustness] 자문 검토가 NOT-READY였다(Major 3·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) reviver를 뺐다. 검토자가 잰 값이 64 MiB에서 1.1~1.8초였다. 검증기는 알려진 필드만 복사하고, 자유 키 맵만 금지 키를 검사한다. 넘으면 캐시 상한을 32 MiB로 낮춘다.
  - (2) ESLint 경계를 flat config에 넣는 법을 적었다. B1·B3은 기존 블록에 합치고, B2는 새 블록에 기존 값을 되풀이하며 기존 `clockSelectorsWith`를 쓴다.
  - (3) 같은 틱 순서는 질의 `isStalled(at)`로 정했다. 제때 시점 처리는 한 번의 동기 단계다.
  - Minor 반영:
    - `vite.config.ts` 청크 이름 묶음
    - vitest include 세 줄
    - 출처 삭제는 출처별 표식으로 하고 `isCurrent` 콜백 계약을 둠
    - 구조 시험을 `this.current =`와 표 변경 위치로 바꿈
    - 1 MiB 하위 읽기로 진척을 셈(약 100 KB/s 미만 저장소 위험 기록)
    - 최대 순간 메모리 어림(출처당 약 64 MiB)
    - `read-cache/` 0700 좁히기와 sweep의 이름·링크 처리
  - 기능 설계 BR312.2·312.7·313.1도 같이 고쳤다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-13T00:40:00Z — [unit u37-style-foundation] NFR 요구 단계의 두 항목을 고쳤다. NFR4.371의 "새 문구 없음"은 `u4.graph.retry` ko·en 한 쌍이 생기는 것으로 바뀌었다. NFR6의 "N/A"는 그래프 자리의 지연 실패 경로가 생기는 것으로 바뀌었다. 바뀐 내용은 performance-design 1절에 적었다(NFR 요구 검토 Major).
- 2026-11-13T01:05:00Z — [unit u32-anomalies] 기능 설계와 NFR 요구에서 다섯 가지가 바뀌었다(logical-components 4절). (1) 목록 키에 mappingVersion·dataMode를 더했다. (2) 고정 시각은 U7 `loadAnomalyAsOf`가 읽고 main.ts가 Promise로 넘긴다. (3) ESLint 메시지는 41→47이다(NFR11.321의 43을 고침). (4) 답 하나의 items는 500줄까지다. total·counts는 전체 값이고, 잘리면 안내 한 줄을 둔다(C48 계약 시험에 items ≤ total). (5) NFR1.321의 cold는 U23 정의(자기 목록만 비움)로 고쳤다. 검토는 NOT-READY(Major 3·Minor 7)였다. 자문 검토라 판정 뒤 Guard Policy off에서 모두 문서에 반영했다.
- 2026-11-13T06:30:00Z — [unit u38-shared-components] 검토는 READY였고 Major 2·Minor 2가 나왔다. 판정 뒤 고쳤다. (1) 새 판 글자 변수 11개의 라이트·다크 hex 표와 colors.ts `TINT_TEXT_OWN` 고르기 규칙을 넣었다. S5는 부품이 실제로 쓰는 변수로 잰다. (2) 포커스 보임 시험을 jsdom 단위(S10a)와 Chromium e2e(S10b)로 나눴다. Minor는 같은 hex를 두 번 적은 쌍의 일치 시험과, 문구 몫을 따로 재는 것이다.
- 2026-11-15T08:50:00Z — [unit u39-screens-shell-dashboard] 다른 점 다섯(logical-components 3절). 가장 큰 것은 [설정] 개수 배지다. 엷은 판 색은 본문 바탕에 맞춘 값이라 어두운 띠 위에서 대비가 맞지 않는다. 그래서 `TintedBadge` 대신 띠 경고 글자 토큰으로 그린다. 정렬은 순수 `top-bar-items.ts`(PATH_TARGETS 68곳째)에 둔다. 주별 표 지연 청크는 진입이 넘칠 때만 만든다. e2e 증가 어림은 약 55초다. 질문은 두지 않았다.
  - 검토는 READY였다(Major 2·Minor 5). 판정 뒤 모두 반영했다.
  - (1) 숨긴 히어로 h2는 첫 실행 안내 카드의 포커스 대상이었다. 포커스 대상을 보이는 히어로 section으로 옮긴다(`HERO_FOCUS_ID`, 두 파일).
  - (2) 저장소 함수 `sample-notice-storage.ts`도 경로 목표에 넣는다(67 → 69).
  - Minor:
    - inline 알림을 나누는 자리, 필드 표, 닫기 이름 우선순위, 감싸개 div를 정했다.
    - 폭 훅의 모듈 수준 함수와 가짜 matchMedia 모양을 정했다.
    - 주별 표 청크는 임시로 빼 본 순효과가 −200B보다 작으면 쓰지 않는다.
    - 띠 대비는 기존 U37 단언을 참조하고, 새 시험은 포커스 윤곽만 더한다.
    - 쌓임 axe는 창 900px에서 먼저 쌓임을 단언한다.
    - e2e는 언어·테마·모드를 모두 가로채 서버 설정을 바꾸지 않는다(어림 약 58초).
- 2026-11-15T04:50:00Z — [unit u33-briefing-thread] 기능 설계와 다른 점 일곱(logical-components 4절). (1) U32 특이점 서비스가 목록을 두 칸 든다. 정시 기준(브리핑)과 지금 시각 기준(대시보드)을 번갈아 부를 때 cold가 되풀이되기 때문이다. (2) 웹 브리핑 파일은 `briefing/` 하위 폴더이고 새 청크 `briefing`에 든다. (3) 진입 문구는 새로 만들지 않는다. (4) e2e는 4782의 두 번째 서버에서만 가짜를 켠다. 한 서버에 켜면 기존 U32 e2e의 특이점 목록이 카드로 바뀐다. (5) U6·U10은 구조 타입 문으로만 받는다. (6) 실제 클라이언트 고유의 진입 금지 글자는 U35가 더한다. (7) 감시 시간 시작값은 60초 + 5초다. 질문은 두지 않았다.
- 2026-11-15T05:20:00Z — [unit u33-briefing-thread] 자문 검토는 READY였다(Major 2·Minor 9). Guard Policy off라 판정 뒤에 모두 반영했다.
  - (Major 1) 같은 (범위, 언어) POST 둘이 재료 모으기의 await 동안 함께 지나면 작업이 둘 생긴다. 그래서 등록 직전에 await 없이 작업 색인을 다시 찾는다. 시험으로 느린 재료 문과 동시 POST 둘을 보내 호출이 1인지 본다.
  - (Major 2) 포트를 C54 모양 그대로 둔다(`pack`, `usage`, `stopReason`). `signal` 하나만 더하고 계약에 변경 메모를 남겼다. keyId의 `modelId`는 main.ts가 넘기는 모델 설정에서 호출 전에 온다.
  - Minor:
    - Bedrock 바탕 블록을 둔다. `.js`·`.mjs`는 글자 검사 시험이 맡는다.
    - asOf는 밀리초로 정규화한다. 옛 스냅샷 칸은 지운다.
    - 작업 중 응답의 `packHash`는 작업의 해시다.
    - no-store는 `onSend` 훅으로 단다. 본문은 `spaceKey`·`intentKey`다.
    - PATH_TARGETS를 62 → 67로 바꾼다. tech-stack NFR9.331에도 변경 메모를 남겼다.
    - `startLoading` 자리, 기다림 2초 상한, `close`, 모드 변경을 정했다.
    - 꺼짐 상태에서는 목록을 먼저 그린다. `bundlesOf`에 `prefix` 인자를 더한다.
    - 재료 모으기 첫 측정과 대안(`scopeRuns`)을 정했다.
    - traceability에 ID 넷을 더했다. 끝 줄에 `key`를 넣었다.
- 2026-11-16T03:20:00Z — [unit u40-screens-intent-detail] 검토는 READY였다(Major 2·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major 1) traceability에 NFR id 8개(NFR4.401·5.401·6.401·9.401~9.403·11.401·12.401)를 더했다.
  - (Major 2) 처음 설계는 KPI 줄 높이가 보조 줄만큼 바뀌는 것을 통과로 적었다. 이것은 NFR1.402를 조용히 푼 것이었다. 그래서 기준을 0으로 되돌렸다.
    - 칸마다 보조 줄 자리를 두 줄로 고정한다(`secondaryLines`).
    - 지렛대의 규모 글자는 160px 칸에서 4~6줄이 되었다. 요청자에게 Q1을 물어 A(KPI 줄 아래 한 줄)로 정했다. 새 자리 `intent.detail.leverage`를 두고 C59에 변경 메모를 남겼다.
    - 추적 칸 링크는 칸 라벨로 옮겼다. 기능 설계 BR402.3·402.4에 `change:` 줄을 남겼다.
  - Minor 반영:
    - 다시 시도 뒤 포커스는 부른 횟수 ref와 칸 안 표시로 정했다. 시각 숨김은 `.atlas-visually-hidden`으로 확정했다.
    - MetricCard는 U18 소유로 단독 실행 값을 적는다. CSS 순서도 정했다.
    - U46·표 전환 test id 시험을 이동 목록에 넣었다. 빈 간트는 청크 뒤에 판정하고, 표 보기의 차트는 `hidden`으로 숨긴다.
    - 피드 단추 규칙은 굵기만 빼고 모두 옮긴다. `aria-controls` 대상은 `u4-gantt-body`다.
    - e2e는 상태를 모아 불러오기 8회·axe 11회, 약 52초다.
    - `u4.hours.elapsed`는 지우지 않는다.
- 2026-11-14T09:10:00Z — [unit u46-empty-states] 검토는 READY였고 Major 1·Minor 6이 나왔다. 판정 뒤 고쳤다. 비용 화면의 빈 자리는 비용 없는 기간으로는 나타나지 않는다(Major). 그래서 도넛·일별은 `page.route` 가짜로 띄우고, 막대는 화면 시험으로 확인할 수 있다고 적었다. 보고 탭의 선례는 `page.route`로 고쳤다. S7은 부품 test id를 기다린 뒤 axe를 돌린다. cost-charts 값에 출처를 달았고, 진입 표의 `place` 문자열, 추적의 NFR7·NFR10도 고쳤다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T13:12:00Z — [unit u30-shared-helpers] 진입 묶음 영향을 직전 빌드(`6efaec8` dist)에서 흉내 내 쟀다. 쌍둥이 제거 −109B, 훅 합치기 약 +42B, 합계 약 −67B(gzip)다. 실제 코드가 아니라 ±150B 오차가 있다고 적었다.
- 2026-11-13T00:40:00Z — [unit u37-style-foundation] 그래프 지연 분리 대가로 의사결정 탭을 처음 열 때 청크를 한 번 받는다. 로컬 앱이라 짧고, 기다리는 동안 기존 u4 문구가 보인다.
- 2026-11-15T04:50:00Z — [unit u33-briefing-thread] Bedrock 가져오기 경계는 블록 28곳을 손으로 고치지 않는다. 내보내기 직전에 `withBedrockBoundary`가 모든 블록에 덧붙이고, 예외 블록 하나를 맨 뒤에 둔다. 빠뜨림은 `calculateConfigForFile` 설정 시험이 잡는다. 대가로 설정 파일에 후처리 함수가 하나 생긴다. 실측(Node 22, 메모리 안): 사실 150개 묶음 정렬·해시 0.43ms(36,682B), 가장 큰 항목 47,430B, 그 항목 200개 parse 6.39ms. 측정은 `node -e`로만 했고 파일을 쓰지 않았다.
- 2026-11-16T03:05:00Z — [unit u40-screens-intent-detail] 간트는 자리 전체가 아니라 몸통만 청크로 뺐다(U37 그래프와 다름). 머리(h2, 선택 안내, [선택 해제], 표 전환)는 진입에 남는다. 진입 감소가 그만큼 줄지만, 불러오는 중에도 제목 순서와 `aria-labelledby` 대상이 그대로다. 그래프 눈금 계산은 새 순수 파일 `axis-ticks.ts`에 둔다. U27 소유 `label-visibility.ts`에 더하면 U27 단독 실행의 95%가 깨진다. 그래서 PATH_TARGETS는 69 → 71이다. 추적 칸 링크는 지금 문구를 그대로 쓰고, 단계 띠 아이콘은 글자로 그려 진입 바이트를 아낀다. 질문은 두지 않았다.
- 2026-11-13T01:05:00Z — [unit u32-anomalies] 응답 크기는 바이트가 아니라 줄 수(500)로 묶었다. 키가 4,096자에 가까운 비정상 입력은 바이트가 묶이지 않는다. 그 대신 계약 모양(`total`이 따로 있음)을 그대로 쓰고, 화면은 높은 순 500줄을 보인다. perf 문은 U23처럼 가짜로 둔다. 실제 문 슬롯 만들기는 각 문 단위의 perf가 잰다.
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 클라이언트는 `@aws-sdk/client-bedrock-runtime` InvokeModel로 정했다. 프로필은 `@aws-sdk/credential-provider-ini` `fromIni`로 읽고, 인증은 SigV4로 고정하고, 엔드포인트는 명시하고, 다시 보내기는 0이다.
  - Mantle은 모델 id·IAM 동작이 FD와 달라 탈락했다. 근거는 Anthropic 문서다.
  - 새 패키지는 27개 대 106개였고, 두 audit 모두 0건이다.
  - 값: effort `medium`, 출력 상한 16,000, 입력 상한 40,000, 시간 제한 60초. 최악 묶음 어림은 31,800토큰이다(측정 스크립트는 `.aidlc-scratch/`에 두고 커밋하지 않음).
  - 스키마는 지원 부분집합으로 줄여 보낸다. 질문은 두지 않았다.
  - 검토는 READY였다(Major 2·Minor 6). 판정 뒤 모두 반영했다. 인증은 세 겹으로 고정하고, 자격 증명 오류는 고정 이름으로 바꾼다. 가드레일도 거부로 본다. 그 밖에 스키마 허용 목록, 클라이언트 은퇴, 차단 길 여덟, 표지 목록 분리를 넣었다.
- 2026-11-17T15:10:00Z — [unit u43-space-status-glossary] 질문은 두지 않았다.
  - 메모 칸: `spaceCounts`·`pending`을 넓혀 판정 1회
  - 문: `listSpaces`
  - 진입: 어림 +340~500B, 줄이는 순서 셋
  - 청크: 카드는 `anomalies`, 풀이는 새 `glossary`
  - 경계 메시지: +2
  - 검토는 NOT-READY였다(Major 3·Minor 7). 판정 뒤 모두 반영했다.
    - 스페이스 목록은 스냅샷에서
    - 봉투는 `{ data, meta }`
    - 지렛대 칸은 `labelRef` 밖, 감사 가능성은 `Header` `info`
    - 진입 어림은 +370~550B, 넘으면 먼저 묻기
    - ADR-U43-1
- 2026-11-17T11:40:00Z — [unit u36-briefing-controls] 질문은 두지 않았다.
  - 202 뒤에 장부를 쓰고, 두 저장소의 기억 사본을 한 틱에 읽어 작업과 대조한다(PD-1).
  - 보내기 전에 끝나는 길은 `abortBeforeSend` 하나로 모았다. reason은 여섯이다.
  - 동의 모달은 진입 파일이 부르는 `briefing-consent` 청크다. 미리보기는 `briefing` 청크다.
  - 샘플은 u7-demo가 읽는다.
  - '보내지 않음'은 오류 이름 허용 목록 셋으로 가른다.
  - 새 순수·핵심 파일 다섯을 PATH_TARGETS에 넣어 89가 된다.
  - 검토는 READY였다(Major 2·Minor 7). 모두 반영했다.
- 2026-11-18T12:55:00Z — [unit u42-screens-lists-settings] 질문은 두지 않았다.
  - 동의 필요 판정은 GET의 `consent.state`와 받는 곳 바뀜으로 한다(`needsConsent`).
  - 통제 모듈 불러오기는 약속을 기억하고 실패하면 지운다(진입 `boundary.tsx`).
  - 구분선 색은 `--atlas-shell-border`, 토큰은 `--atlas-size-*`다.
  - 탐색 안내는 `Table` `filter`(`notice` 속성) 자리다.
  - 검토는 NOT-READY였다(Major 3·Minor 7). 모두 반영했다.

- 2026-11-19T09:40:00Z — [unit u44-org-briefing] 질문은 두지 않았다.
  - 조직 묶음 메모는 칸 하나다. 적중해도 가명표 LRU를 되살린다. 지금 키일 때만 담는다.
  - 스페이스 상황은 `spaceStatuses({ asOf })`로 정시 기준이다. 같은 특이점 메모 칸을 쓴다.
  - `fact-drafts.ts` → `org-pack.ts` 한 방향이다. 합계는 자르기 밖이다.
  - 라벨은 최종 글자로 가린다.
  - `BriefingPanel`은 `fallback`을 속성으로 받는다.
  - 검토는 NOT-READY였다(Major 3·Minor 6). 모두 반영했다.

- 2026-11-19T17:00:00Z — [unit u45-briefing-export-diff] 질문은 두지 않았다(결정은 NFR 요구 Q1 A·Q2 A에서 끝남).
  - 차이는 `decide()` done 두 갈래의 같은 동기 구간에서 계산한다. `diffFor()`는 한 `try`로 감싸 던지면 diff 없음이다. 직전 가명표는 LRU를 건드리지 않고 읽는다(`peekPseudonyms`).
  - 보고 절 콜백은 `SlotProps`의 선택 필드 `onSection`이다(ADR-U45-1, 문맥은 글자 값만이라). 기능 설계 BR454.1에 변경 줄을 달았다.
  - 보고 절은 자기 폴링(타이머 하나, 의존에 보이는 답)과 같은 언어의 직전 값 유지로 깜빡이지 않는다. 구조는 서명(언어·시간대 포함)이 바뀔 때만 layout effect로 올리고, 사라질 때 null을 올린다.
  - `briefing-report` 그룹과 `isAnomaliesModule` 제외, check-bundle `forbid` 단언을 정했다. `briefing` 경로가 넘치면 `briefing-diff`로 떼는 할 일 셋도 적었다.
  - `BriefingDiff.pseudonymsKept`를 더했다(웹에 '사람 N' 판정을 두지 않으려고). entities.md에 변경 줄을 달았다.
  - 검토는 READY였다(Minor 9). 모두 반영했다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:15:00Z — [unit u30-shared-helpers] 검토(READY, Major 1·Minor 5)를 코드 계획으로 넘긴다. (R-01 Major) S10·S11은 "값을 돌려준 뒤 다시 비교·await 없음"을 입증하지 못한다. 그래서 다음 셋으로 바꾼다. 헬퍼 시그니처에 저장소·id가 없다는 것을 설계 규칙으로 둔다. V1·V2 자리(u4·u5·u6·u8·u8-value·u10)마다 "비교부터 return까지 await 없음" 구간이 그대로인지 코드 요약 표에서 확인한다. 헬퍼 때문에 마이크로태스크 hop이 늘어나는 것과 u4 `view()` 호출자에 영향이 없다는 근거를 적는다. (R-02) share 표 시험은 같은 실제 키로 다시 마운트해서 실패 항목이 지워졌는지 확인하고, 201번째 키 시험을 따로 둔다. (R-03) snapshot·app-shell 전용 ESLint 블록은 없다. S6은 세 파일과 금지 목록을 적은 정적 시험 하나로 확정한다. (R-04) `for (let attempt`는 20곳이다. `u6-governance/catalog/store.ts:208`의 id 뽑기는 대상이 아니다. FD 합계는 원래 19였다. U7 `demo-featured` 로그는 루프 안에 있으니, 헬퍼 호출 뒤로 옮기되 내용은 그대로 둔다. (R-05) 얇은 위임 바이트를 추정에 넣는다. 대응 2번은 효과가 없으므로 빼고 바로 요청자에게 묻는다. 추정 CI 여유가 약 830B라 Node 22 재측정은 필수다. (R-06) U4·U6 load는 signal을 받지 않는 채로 둔다. 그래서 중지는 없고 답 무시만 지금과 같다. 신호를 넘기도록 바꾸지 않는다고 코드 계획에 적는다.
- 2026-11-13T00:45:00Z — [unit u37-style-foundation] 검토(READY, Major 2·Minor 5)를 코드 계획으로 넘긴다.
  - **(Major) 색 시험 최솟값이 올림된 값이다.** 굳힌 hex로 직접 재면 라이트 대비는 3.010099이고 3.0101보다 작다. 그래서 기대값을 내림한 값(3.0100, 3.7324, 10.079, 16.623, 23.012)으로 고정한다. 다만 16.623·23.012는 굳힌 hex로 다시 재서 내림한다. 코드 생성 첫머리에 시험을 한 번 돌려 확인한다. "기준 3:1·ΔE 10보다 위에 있는 실측 최소"라고 적는다.
  - **(Major) 판정 범위를 정한다.**
    - 인라인 style 판정 범위를 넓힌다. `style={이름}`으로 넘기는 `CSSProperties` 상수도 읽는다.
    - 키는 접두사로 판정한다(margin·padding·gap·rowGap·columnGap·fontSize·font로 시작하는 모든 키).
    - 지금 걸리는 두 상수는 FD대로 고친다. `VISUALLY_HIDDEN`은 clip-path 방식으로 바꿔 −1px를 없앤다. 히트맵 `HEAD`의 `12px`은 글자 토큰 var로 바꾼다. 허용 목록은 더하지 않는다.
    - 템플릿 글자(`${}`)가 든 객체는 통과 표본 하나, 실패 표본 하나에 넣는다.
  - (Minor) 표지 `atlas-token-table-v1`은 별도 내보내기가 아니라 표 객체 안의 값으로 둔다. 그래야 트리 셰이킹으로 사라지지 않는다.
  - (Minor) 판정 규칙의 빈틈을 다음과 같이 막는다.
    - `var(--x, 7px)` 대체값의 날 길이를 금지한다.
    - 속성 이름 정규식, % 단위, 음수 값 처리를 정한다.
    - reduced-motion 블록의 `animation: none`은 깜빡임과 함께 블록째 지운다.
    - 훑은 파일 수가 250 이상인지 단언한다.
    - 표본을 규칙별 목록으로 둔다.
    - 문자열 안의 `//`는 주석으로 보지 않는다.
  - (Minor) kebab 규칙은 정규식 `Blue([12])(\d{3,4})$`이다. 시험 대상은 Blue11200·Blue1300·Blue1700과, 바뀌지 않아야 하는 기존 이름의 대조 단언이다.
  - (Minor) 보안 설계 SC-1의 `style-src`는 사실 `default-src 'self'`다(문구만 틀림). SC-5에는 `top-bar.css`가 shell 변수를 제대로 이어 쓰는지 보는 소스 시험이나 상단 표시줄 e2e axe를 더한다.
  - (Minor) 코드 생성 첫머리에 `u4-graph` testid를 쓰는 시험을 훑는다. "직접 그림"과 "등록 자리 경유"로 나눠 목록을 남긴다. 대상은 u11 graph-zoom·graph-a11y, u27 graph-labels, u14 kind-badge, u7 scenes, e2e u7·u11·u27이다. 시연 강조 3초 창(`HIGHLIGHT_TIMEOUT_MS`)과 청크 로딩이 겹치는 e2e 한 건을 확인한다.
- 2026-11-13T01:05:00Z — [unit u32-anomalies] 코드 계획으로 넘긴다. 진입 흉내 측정(600B), 데모 파일이 U6 문서 목록·수집 수치를 바꾸는지 확인, 자리 셋이 기존 e2e 배치를 바꾸는지 확인, 잘린 목록 안내 문구 `u11.anomalies.truncated` ko·en, `isAppPath` 시험 표본(S10).
