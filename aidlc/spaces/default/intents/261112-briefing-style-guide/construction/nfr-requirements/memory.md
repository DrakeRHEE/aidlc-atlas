<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T16:30:00Z — [unit u45-briefing-export-diff] 요청자 Q1 A: 진입 몫 +500B(판정선 705,473B). Q2 A: 보고 절은 새 지연 청크 `briefing-report`(4,096B)다. 검토는 NOT-READY였다(Major 4·Minor 5). Guard Policy off라 판정 뒤 모두 반영했고 다시 검토하지 않았다.
  - (R-01) `useResource`에는 폴링이 없고 `reload()`는 값을 null로 돌려 깜빡인다. 그래서 보고 절이 타이머 하나로 자기 폴링을 하고 새 답이 올 때까지 직전 값을 보인다(NFR1.454). 기능 설계 BR451.2에 변경 줄을 달았다.
  - (R-02) 보고 영역 높이 예산(합 8,000 CSS px, 여유 10%)을 정했다. 지금 높이는 코드 생성 첫 단계에서 1440·900px로 잰다. `pageSlices` 순수 시험과 최악 크기 e2e를 더했다.
  - (R-03) 20ms 시험은 U33 perf 파일로 옮겼다(perf 10파일 그대로). 최악 세계는 200개 중 같은 범위 199개가 건너뜀 대상인 경우다. "같은 범위만 훑는다"를 "전체를 한 번 훑어 거른다"로 고쳤다.
  - (R-04) `isAnomaliesModule`이 `report/`를 빼고, check-bundle이 금지 청크를 단언해 빌드를 실패시킨다. 전용 문구 파일과 청크 어림(약 3.3KB)을 적었다.
  - Minor: 실제 모드 파일에 되돌린 이름이 들어감(안내 없음, 화면에 보이는 그대로), `onSection` 구조는 메모리에만, 대응표 보완, `BRIEFING_PURE_FILES`에 `diff`, 계산은 동기, 직전 가명표는 LRU를 갱신하지 않고 읽음, `briefing` 경로 상단 16,395B와 미리 정한 후속(`briefing-diff` 청크), `onSection(null)` 수명.
- 2026-11-19T09:00:00Z — [unit u44-org-briefing] 요청자 Q1 A: 진입 몫 +300B(판정선 705,238B). 시간은 NFR1 그대로(조직 GET·미리보기 cold 1,000ms·warm 300ms). 검토는 READY였다(Major 2·Minor 5). 판정 뒤 모두 반영했다.
  - perf 세계에 사람 300명과 라벨 이름을 넣는다(`briefingWorld`는 사람 문이 비어 있음).
  - 메모를 둘(스페이스 상황, 조직 묶음)로 정했다. 키, 보관 하나, 무효화 조건을 적었다.
  - 부분 예산을 코드 생성 첫 단계에서 잰다.
  - 토큰 어림은 약 33,700이다.
  - 다른 범위의 동시 POST와 장부를 시험한다.
  - 라벨 가명 출처 다섯을 시험한다.
  - 규칙 → NFR 대응표를 둔다.
- 2026-11-12T13:02:00Z — [unit u30-shared-helpers] 종류가 library라 보안·기술 선택 문서만 만들고, 이 단위에 걸리는 성능·호환·견고성·묶음·시험 요구는 tech-stack-decisions 2절에 함께 적었다. 파생 ID는 단위 번호를 붙인 NFRx.30y로 했다(직전 인텐트의 NFR3.282 선례).
- 2026-11-13T00:20:00Z — [unit u37-style-foundation] 조건 (c)를 "같은 화면"으로 좁혔다(요청자 NFR 요구 Q1 A). 모델·에이전트 비교는 빼고 플러그인 비교는 남겼다. 사람 레인 색은 의사결정 탭 전용이고, 그 탭에는 다른 범주 색이 없다. 검토가 코드로 확인했다.
- 2026-11-13T00:40:00Z — [unit u32-anomalies] 질문은 두지 않았다. 한도는 요구사항 NFR1·NFR8과 U23 perf 선례(예열 뒤 중앙값, CI ×2)에서, 보안은 project.md Forbidden 세 규칙에서 바로 나온다. 동시 요청은 새 공유 장치 없이 U8 캐시 방식(다 만든 뒤 현재 스냅샷일 때만 넣음)을 따른다.
- 2026-11-13T06:20:00Z — [unit u38-shared-components] 질문은 두지 않았다. 진입 몫은 목표 +2,500B로 두었다(어림 약 2,400B, 여유 7,579B). 이렇게 하면 뒤 단위들이 쓸 몫이 약 5,000B 남는다. 줄이는 순서는 엷은 판 변수만 대상이다. 문구와 부품 코드는 AC6.1.1 때문에 줄일 수 없다.
- 2026-11-15T08:30:00Z — [unit u39-screens-shell-dashboard] 질문은 두지 않았다. 진입 몫 목표는 +1,500B다(어림 +1,100~1,600B, 여유 4,205B). 바뀌는 파일이 거의 다 진입에 있어서다. 줄이는 순서는 Popover 내용 지연 청크 → 좁은 메뉴 함수 모음이다. +2,000B 띠를 넘으면 묻는다. 폭 행렬 e2e는 서버를 다시 띄우지 않고 `page.route`로 상태를 바꿔, CI 두 작업의 증가를 1분 안에 둔다.
  - 검토는 READY였다(Major 2·Minor 3). 판정 뒤 모두 반영했다.
  - (1) Popover·Grid는 이미 진입에 있었다. 그래서 줄이는 수단을 주별 표 지연 청크 하나로 바꿨다. 목표는 +1,400B, 멈춤 띠는 +1,800B로 낮췄다. 뒤 단위 몫을 표로 적었다(약 2,700B).
  - (2) 샘플 안내 상태는 `/demo/featured` 가짜 응답이 필요하다. 전환 실패는 `/status`의 두 모드 값을 다르게 주어 만든다.
  - Minor:
    - 폭 행렬 시간을 약 49초로 어림했다. 설정은 `afterAll`에서 되돌린다.
    - Popover는 `dismissButton={false}`로 쓴다. axe 대상은 5묶음이다. Alert는 불러올 때 알리지 않는다(NFR3.396).
    - 정렬 함수는 새 순수 파일 `top-bar-items.ts`에 둔다(PATH_TARGETS 67 → 68).
- 2026-11-14T09:00:00Z — [unit u46-empty-states] 질문은 두지 않았다. 진입 몫 목표는 +900B다(여유 4,820B). `empty-states` 청크 한도 4,096B는 바꾸지 않는다. 넘으면 문구를 줄이고, 그래도 넘으면 멈추고 묻는다. 소유 목록은 바꾸지 않는다(`empty-state-places.ts`는 u28 소유).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-13T00:20:00Z — [unit u37-style-foundation] 기능 설계 BR374.2의 (c)는 모델·에이전트·플러그인 셋과 비교하라고 했지만, NFR3.371이 그것을 좁혔다(요청자 결정). rules.md는 고치지 않았다. 코드 생성은 NFR3.371을 따른다.
- 2026-11-13T00:40:00Z — [unit u32-anomalies] 검토는 READY였고 Minor 5건이 나왔다. Guard Policy off라 판정 뒤에 문서를 고쳤다. (1) NFR1.327의 "판정 1회"를 U8 캐시 방식으로 바꿨다. (2) NFR1.321의 cold를 새 앱·빈 슬롯으로 정하고, 판정 몫은 100ms로 나눴다. (3) 표 해석을 새 파일 `record-reader/deferred-backlog.ts`로 정했다. (4) 선형은 1,000 대비 2,000 인텐트 중앙값 비 2.5 이하로, 메모리는 perf 파일 판정 하나로 정했다. (5) 진입 +600B는 추정이라고 적었고, FR7.1이 U31로 넘어간다는 것을 traceability에 적었다.
- 2026-11-13T06:20:00Z — [unit u38-shared-components] 검토는 READY였고 Major 2·Minor 4가 나왔다. 판정 뒤 Guard Policy off에서 고쳤다. (1) `delta-format.ts`·`MetricCard.tsx`의 소유 목록은 바꾸지 않는다. 새 분기는 소유 단위 시험에 더한다. (2) 판 hex 표는 `theme-values.ts`에 두어 기존 금지 문자열이 막게 한다. Minor: 진입 구간 규칙(+2,500~3,500B는 진행하고 이유를 적음), R·D 채움 대비 고정, meter 이름 시험, 불러오는 중·오류 상태의 h1 시험, 서버·CSP 변경 없음 한 줄.
- 2026-11-14T09:00:00Z — [unit u46-empty-states] 검토는 READY였고 Minor 5건을 반영했다. 청크는 절반 시점에도 잰다. 청크를 늦춘 가짜 시험을 더했다. e2e로 닿는 자리와 닿지 않는 자리를 나눈 표를 둔다. 판정 명령은 `vitest --coverage tests/u28-visual-polish`다. 진입 판정은 Node 22로 한다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-13T00:20:00Z — [unit u37-style-foundation] 사람 레인 8색은 여유가 두 곳 작다. 대비 3.0101(Blue1300)과 인셉션 색 ΔE 10.079(Pink700)다. 같은 점수의 대안 12개 모두 이 두 색을 품어서 피할 수 없다. 모델·에이전트와는 ΔE 10 미만 쌍이 11개라, 사람 레인 색은 의사결정 탭 전용으로 못박는다.
- 2026-11-14T13:55:00Z — [unit u31-read-robustness] 진입 몫 목표를 +800B로 작게 잡았다. 설정 화면이 진입에 있어서, 큰 파일 목록과 [읽기 캐시 지우기]는 새 지연 청크 `read-settings`로 뺐다. 지금 여유 4,692B를 뒤 단위 열 개(U33~U36, U39~U45)가 나눠 써야 하기 때문이다. 요청자에게 묻지 않았다. U46이 +900B 목표를 둔 선례와 같은 판단이다. 캐시는 암호화하지 않는다. 원본 기록이 같은 디스크에 평문으로 있고, 로컬 앱에는 열쇠를 둘 곳이 없다. 사내 AWS 웹앱으로 옮길 때 다시 정한다(security-requirements.md 2절).
- 2026-11-14T14:30:00Z — [unit u31-read-robustness] 자문 검토가 NOT-READY였다(Major 3·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 통째로 해석하는 파일의 절대 상한을 512 MiB에서 256 MiB로 낮췄다. 512 MiB는 V8 문자열 한계에 걸리기 때문이다. 대상 파일 넷을 적었고, 경계 시험은 가짜 stat으로 한다. 기능 설계의 BR314.2와 4.4절도 같이 고쳤다.
  - (2) 캐시를 정리한다. 시작 때 `read-cache/`의 임시 파일과 고아 파일을 지우고, 깨진 캐시는 이름을 바꿔 남기지 않고 지운다(NFR6.316·6.324, NFR2.314).
  - (3) 캐시 쓰기는 세대를 쥔다. 이름을 바꾸기 직전에 다시 확인하고, 지우기·출처 삭제는 쓰기 줄이 빌 때까지 기다린다(NFR6.323, BR315.5).
  - Minor: perf 새 1파일에 NFR1.315·1.316을 함께 두고 로컬 한도와 CI 2배를 밝혔다. 가짜 시계는 주입한 시계로 정했다. 시작·종료 오류 줄도 로그 규칙에 넣었고, 출처 id가 해시임을 적었다. POST 본문은 1 KiB·JSON만 받고, 경로는 정규화 없이 정확히 비교한다. `isInsideRepo`를 근거로 적었다. 공유 경로 95% 문장과 `reread/` 경계 확인, 되돌리기 확인 기록, check-bundle 상수 작업, 남는 여유 계산을 더했다.
  - 작업 방식 어긋남: 기능 설계 두 파일의 "512 MiB"를 셸 `perl -pi`로 바꿨다(파일 도구 대신). 바뀐 것은 그 글자뿐이다.
- 2026-11-15T04:20:00Z — [unit u33-briefing-thread] 질문 없이 정했다. 진입 몫은 +300B다(브리핑 자리 두 곳의 불러오기만). 시간 요구는 모두 새 perf 파일에서 잰다. 검토는 READY였다(Major 1·Minor 5). 판정 뒤 다음을 반영했다.
  - 202 시간을 warm 300ms·cold 1,000ms로 나눴다. cold는 반복마다 새 서비스로 잰다.
  - 작업 중 GET은 묶음을 만들지 않는다(NFR1.339). 로그 0줄 시험은 `briefing-*` 줄만 센다.
  - 캐시는 30일·200개·20 MB, 시작 색인 200ms다. 전역 작업 상한은 U35·U36이 정한다.
  - 브리핑 캐시의 개인정보 판단을 적었다. 지우는 단추는 U36이 맡는다.
  - 진입 여유 남는 몫 3,668B와 청크 결정을 넘긴다는 것을 적었다.
- 2026-11-16T02:50:00Z — [unit u40-screens-intent-detail] U40이 진입에 더하는 어림(+1,000~1,300B)이 U39가 정한 몫 +500B를 넘었다. 남은 여유 2,433B가 뒤 단위 몫과 거의 같아서 요청자에게 Q1을 물었고, A(타임라인 탭의 간트를 지연 청크로)로 정했다.
  - 간트 파일들을 하나씩 잰 크기 합은 약 6.9KB gzip이다. 진입에서 빠지는 몫은 어림 3.5~4.5KB이고, 기대 순변화는 −2,000B 안팎이다.
  - 대가는 타임라인 탭을 처음 열 때의 불러오는 중 표시다. 간트 컨테이너 머리가 청크 안에 있으니 제목 순서를 불러오는 중 상태에서도 검사한다.
  - 새로 생기는 여유는 뒤 단위 몫 표를 바꾸지 않는다. 공용 여유로 남긴다.
- 2026-11-16T03:00:00Z — [unit u40-screens-intent-detail] 검토는 READY였다(Major 1·Minor 4). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major) 간트 CSS를 통째로 옮기면 그래프 툴팁(`.u4-gantt-tooltip*`)과 피드 묶음 단추(`.u4-gantt-group-toggle`, `.u4-feed-group*`)의 스타일이 청크를 받기 전에 사라진다. 그래서 규칙 단위로 나누는 NFR8.406을 새로 두었다. 툴팁과 피드 규칙은 진입에 남기고, 피드는 자기 클래스로 바꾼 뒤 옮긴다.
  - Minor 반영:
    - 진입 순변화를 재는 기준을 U39 뒤 707,177B로 밝혔다. 간트만 옮긴 첫 빌드의 감소가 2,000B보다 작으면 알린다. 간트 문구는 진입에 남는다고 적었다.
    - 지연 자리의 이름을 정했다(NFR3.408). 시험 id, 콘솔 이름, 문구, 다시 시도 뒤의 포커스, 탭 목록 위치가 들어간다.
    - 영향받는 시험 목록을 적었다. 시연 장면 6에서 청크를 받지 못하는 경로도 넣었다.
    - `gantt-groups.ts`가 U17 소유로 95%를 지키는지 U17 단독 실행에서 확인한다. check-bundle·PATH_TARGETS 개수 시험도 확인 목록에 넣었다.

- 2026-11-16T07:05:00Z — [unit u41-screens-reports-cost] 질문은 두지 않았다. 진입 몫은 U40이 정한 +400B 그대로다. 어림은 +300~500B다. 비중 표와 비용 컨테이너 틀은 도달성 때문에 진입에 남아 줄일 거리가 적다. 그래서 줄이는 순서 셋을 두고, +600B를 넘으면 멈추고 묻는다. 가장 빠듯한 것은 `report-charts` 청크다(8,632B / 10,905B). 넘으면 한도를 바꾸지 않고 범례·포커스 줄 코드를 줄인다. U40 CI 실패를 보고 글자 폭 위험 규칙(NFR9.414)을 더했다. 로컬 macOS 글꼴의 통과가 CI 리눅스 글꼴을 대신하지 못한다.
- 2026-11-16T07:20:00Z — [unit u41-screens-reports-cost] 검토는 NOT-READY였다(Major 3·Minor 5). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major 1) 어림에 색 토큰을 빠뜨렸다. 넣으면 +650~800B다. 요청자에게 Q1을 물어 A(몫 +800B, 공용 여유에서 400B)로 정했다. 점 글자 색은 고정 색 둘만 토큰으로 두고 선택 표는 청크에 둔다(BR417.1 `change:`). 줄이는 순서마다 절감 어림을 적었다.
  - (Major 2) e2e 45초는 로컬 어림처럼 보였다. 그러나 비 2.73을 곱하면 121초가 된다. U40 실측(로컬 13.1초)을 기준으로 다시 어림하니 로컬 약 12초, CI 약 33초다.
  - (Major 3) 폭 판정의 분모(`clientWidth`)·분자·오차 1px를 정했다. 가장 긴 이름의 가짜 응답으로도 확인한다.
  - Minor: <0.1% 규칙은 순위만, axe 전에 다섯 단계를 단언, 단계 1 ≥ 3.1, 가짜 응답 이름 목록, 청크 숫자 고침, 내보내기 뒤 포커스.
- 2026-11-16T11:50:00Z — [unit u34-briefing-privacy] 질문은 두지 않았다.
  - 시간 한도는 U33 그대로이고, 새 한도는 사람 2,000명 묶음 만들기 40ms 하나다.
  - 진입 묶음은 +60B(U34 몫 없음)다.
  - 사람 문이 실패하면 닫힌 쪽으로 실패한다(실명을 가리지 못한 묶음은 보내지 않음).
  - 이름 찾기 방식은 NFR 설계가 실측해 고른다.
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] 요청자 답은 Q1 A, Q2 A다.
  - Q1 A: effort·상한·시간 제한은 실제 호출 없이 정하고, Build and Test 1회로 확인한다. 시간 제한은 60초로 시작한다.
  - Q2 A: 프로필 공급자 패키지는 트리에 이미 있는 같은 판일 때만 직접 의존 둘째로 둔다.
  - 진입 판정선은 공용 여유에서 +300B다(U35 몫 없음, 기대 +150~300B).
  - 스로틀링도 다시 보내지 않는다. 보낸 호출 수와 비용을 맞추기 위해서다.
  - FR4.4·NFR2의 "SDK 기본 체인" 변경 메모를 이 단계에서 더했다.
- 2026-11-17T01:10:00Z — [unit u35-bedrock-client] 검토는 NOT-READY였다(Major 3·Minor 6). 판정 뒤 모두 반영했다.
  - (1) 네트워크 차단 도우미(다섯 길, 루프백 통과, 자체 시험)
  - (2) 자격 증명·엔드포인트는 실제 SDK + 요청 처리기 주입으로 증명
  - (3) 깨진 설정 섹션은 지금 `sections.ts` 규칙(이름 바꿈, warn, 섹션 기본값)
  - Minor: 판정 방법, 모든 JS 표지 검사, 선택 기준 필수와 비교, ARN 출처
- 2026-11-17T14:10:00Z — [unit u43-space-status-glossary] 질문은 두지 않았다.
  - 시간 한도: U32 한도 그대로
  - 진입: +400B(몫 표)
  - 청크: 카드는 `anomalies` 청크에, 새 `glossary` 청크는 4 KB로 시작
  - 카드: 상한은 없고, 스페이스 200개에서 응답 200KB 이하
  - termId 대응 표: 용어집 옆 순수 표(U33 경로 보호)
- 2026-11-17T14:40:00Z — [unit u43-space-status-glossary] 검토는 NOT-READY였다(Major 4·Minor 7). 판정 뒤 모두 반영했다.
  - perf 세계: `anomalyWorld`
  - 동시 호출: 판정 1회(메모 칸에 약속)
  - 진입: 판정선 하나(705,419B), 진입 목록 여섯
  - 청크: `briefing` 경로도 함께 보고, `glossary` 청크 설정
  - PATH_TARGETS: 84
- 2026-11-17T11:00:00Z — [unit u36-briefing-controls] 요청자 Q1 A: 하루 20회, 최댓값 200회.
  - 검토는 READY였다(Major 2·Minor 11). 모두 반영했다.
    - 되돌리기는 `briefing.json` 키 불변식과 U35 고정 사본 시험으로 본다.
    - 보내는 받는 곳은 POST (13)의 한 번 읽기에서만 온다.
    - 하루 최악 금액 표를 두었다: 기본 $9.6, 200회 $96, 가장 비싼 모델 $240.
    - 미리보기 응답은 160KB(토큰 상한에서 끌어냄)다.
    - 동의 모달은 처음부터 `briefing-consent` 청크다.
    - 설정 부분 axe, Bedrock 1회 확인 네 단계, 계정이 바뀌는 남는 위험, FR4.5·FR4.6 추적을 더했다.
  - 진입 판정선은 706,138B(705,738 + 400)다.
- 2026-11-18T12:40:00Z — [unit u42-screens-lists-settings] 질문은 두지 않았다(UI 단위). 진입 판정선은 706,307B(705,807 + 500)다.
  - 검토는 READY였다(Major 2·Minor 8). 모두 반영했다.
    - 통제 모듈 불러오기의 실패·다시 시도 상태를 더한다.
    - `briefing-settings`에서 늘어나는 다섯을 적고, 넘을 때 기본 길(통제 청크로 옮기기)을 정했다.
    - 스위치의 일곱 갈래 시험을 정했다.
    - 설정 부분은 통제 모듈을 불러온 객체로만 쓴다.
    - 탐색 본문은 `stretch`로 바꾼다.
    - 잴 요소와 600px 판정을 정했다.
    - `resetFakeBriefing`이 프로필·리전도 되돌린다.
    - 캡처는 데모 데이터로만 찍는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:04:00Z — [unit u30-shared-helpers] 검토(READY) Minor 셋을 NFR Design과 코드 계획으로 넘긴다. (1) 시도 함수가 값을 돌려준 뒤 헬퍼가 다시 비교하거나 await 하지 않는다는 불변식 시험. (2) failureLog를 넘기지 않는 자리(U4·U6)는 콘솔 출력 0건. (3) 진입 묶음이 넘칠 때 대응 — 지연 자리 부품을 지연 청크로 빼는 쪽을 먼저 본다.
- 2026-11-13T00:25:00Z — [unit u37-style-foundation] 검토(READY, Major 1·Minor 3)를 NFR Design과 코드 계획으로 넘긴다.
  - (Major) 추정(+450~600B)이 목표(+400B)를 넘는다. 그래서 의사결정 그래프 지연 분리는 사실상 정해진 작업이다. NFR Design이 이 일을 확정 작업으로 적는다. 함께 필요한 것은 다음과 같다.
    - `default` 내보내기 래퍼
    - vite 청크 그룹 `decision-graph`와 check-bundle 조건
    - u4 ko·en 문구 셋(loading·failed·retry)
  - 그 결과 NFR4.371의 "새 문구 없음"과 NFR6의 "N/A"가 바뀐다. 그래프 시험이 비동기 대기로 바뀌어도 단언 수는 줄이지 않는다.
  - (Minor) BR374.2 (c)를 NFR3.371이 좁힌다고 적는다. 플러그인 비교는 "탭이 달라도 보수적으로 남긴다"(비용 없음, 여유 23.0)는 이유를 적는다.
  - (Minor) 색 시험은 굳힌 hex(semantic-colors.css·theme-values.ts)를 비교한다. 테마가 바뀌는 것은 토큰 이름 시험이 따로 잡는다. 최솟값 3.0101·10.079는 시험 기대값으로 고정하고 낮추지 않는다.
  - (Minor) checkEntryTexts에 더할 표지 글자를 이름으로 정한다(tokens.ts에 실제로 있고 진입에는 없는 글자). 정적 시험 대상 파일은 264개다. "약 500개"는 틀린 값이었다.
- 2026-11-13T00:40:00Z — [unit u32-anomalies] NFR Design으로 넘긴다. 진입 몫 +600B는 추정이라 흉내로 재고, 넘칠 때의 대응(문구를 청크로)을 적는다. 데모 deferred-backlog 파일이 U6 문서 목록 수치를 바꾸는지는 코드 생성 첫머리에 확인한다.
