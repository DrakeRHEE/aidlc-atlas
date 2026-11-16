<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] FR8.1의 "쌍둥이 두 쌍" 중 LazyCostCharts ↔ ReportChartsSlot은 데이터 요청이 아니라 지연 청크 자리라, useResource 대신 공용 LazyPlace로 모으는 것으로 읽었다. 대상 목록은 그대로이고 모으는 도구만 맞췄다.
- 2026-11-12T14:50:00Z — [unit u37-style-foundation] AC5.1.1의 "글자 7단계"는 변수 넷(display·metric·body·small)과 Cloudscape 머리 셋(h1·h2·h3)으로 읽었다. 스타일 가이드 2.2 표가 그렇게 적혀 있고, 검토도 맞다고 했다.
- 2026-11-12T14:50:00Z — [unit u37-style-foundation] 종류가 ui라 entities.md는 없다. 대신 rules.md(BR371~BR376)를 두었다. 직전 인텐트의 ui 단위(U24·U25)도 그렇게 했다.
- 2026-11-13T06:10:00Z — [unit u38-shared-components] 시험 대상 화면은 경로 15개로 정했다. 스타일 가이드의 "17개"는 관찰 캡처의 수다. 화면 머리 15개, 표 전부(file:line), 배지, 게이지, "표로 보기" 다섯 곳은 이 단계에서 코드 전수 조사로 확인했다. TableViewToggle은 부품만 만들고, 거는 일은 U39~U42가 한다.
- 2026-11-14T08:55:00Z — [unit u46-empty-states] U28 빈 상태 규칙(지금 문구 = 제목, 한 줄 설명, 문구는 지연 청크, test id 유지)을 그대로 썼다. 같은 문구를 쓰는 구역은 자리 id 하나로 묶었다(U28 explorer.first 선례). 그래서 자리 25행, 코드 위치 28곳, 그려지는 자리 31곳이 된다. 목록 밖 약 35곳은 조사 결과를 인텐트 끝에 deferred-backlog로 옮긴다(Q3 A).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 계약 C58의 gather → compute 시그니처 대신 "한 번의 시도 함수 + 정책(오류 만들기)" 모양으로 정했다. 재시도 루프가 다섯 모양(V1~V5)이라 C58 모양으로는 동작을 그대로 두고 옮길 수 없다. C58이 정확한 모양을 FD에 맡겼고, 계약 검토 R-07도 이것으로 닫는다.
- 2026-11-13T00:10:00Z — [unit u37-style-foundation] 자문 검토가 NOT-READY였다(Critical: 이모지 목록에서 ▶ 넷·⏸ 둘 누락). 처음 훑을 때 쓴 정규식 범위(U+2600~27BF 등)가 U+25B6·U+23F8을 빠뜨렸다. 요청자에게 Q5를 더 물어 A(아이콘)로 정했고, 지적 다섯을 모두 기능 설계에 반영했다. Guard Policy off라 검토 뒤 고침이 받아들여진다. 다시 검토하지는 않았다(자문 1회).

- 2026-11-13T09:30:00Z — [unit u32-anomalies] 자문 검토가 NOT-READY였다(Major 5·Minor 6). 요청자 판단이 필요한 것은 없었고, 모두 규칙을 정확히 하는 지적이라 기능 설계에 반영했다(Guard Policy off, 다시 검토하지 않음). 반영한 것은 다음과 같다.
  - 겹침: 실행 하나에 시간 종류 하나. 긴 대기는 끝난 실행만 본다.
  - 대상 키·행 키: 줄 번호 없이 정하고, id 유일성 불변식을 둔다.
  - 지적 식별: (인텐트, 단계, 단위, id) 단위로 보고, 가장 늦은 처분을 쓴다.
  - 읽기 상태: 범위별 결정표를 둔다.
  - 데모 데이터 둘: 고정 시각과 orders의 deferred-backlog 파일이다.
  - 비교 방식: 비교는 원값으로 하고 정수 비용 비교를 쓴다. `hasUnpriced`·`traceState`로 "없음"과 0을 구분한다.
  - 표시 방식: 대시보드 개수용 counts 선택 필드를 둔다. 빈 상태는 U28 부품으로 그린다.
  - U33 제한: 미룬 항목 라벨은 사실 묶음에 싣지 않는다.
- 2026-11-13T06:10:00Z — [unit u38-shared-components] 검토는 NOT-READY였다(Major 5·Minor 7). 자문 검토라 판정 뒤 Guard Policy off에서 문서에 모두 반영했다. (1) 엷은 판 색은 color-mix 대신 hex로 계산해 두 모드 블록에 적는다. (2) 스파크라인은 선 겹과 점 겹 두 겹으로 그린다. (3) PageHeader는 표와 따로 늘 그린다(목록 표 머리는 h2). (4) 한 줄에 한 번 이유는 두 상태로 좁히고, 도입 전 값은 그대로 둔다. (5) 표 전부 표를 넣었다. Minor: first 2, U40·U41 번호, 점선·채움 글자 색, meter 이름, aria-pressed 뺌, 반올림 뒤 1000 기준과 periodLabel, AC6.2.5 축소 기록. interaction-spec의 TableViewToggle `aria-pressed`는 뺐다.
- 2026-11-14T08:55:00Z — [unit u46-empty-states] 검토는 READY였고 Major 2·Minor 3이 나왔다. 판정 뒤 고쳤다. (1) 숫자를 바로잡았다. Q1의 "27곳"은 어림이었고, 코드 위치는 28곳, 그려지는 자리는 31곳이다. (2) 진입 영향을 적었다. 진입 쪽 코드 위치 15곳이 약 +600~900B다. 목표는 NFR 단계가 정한다. (3) 여러 표를 그리는 곳의 test id는 `<표 id>-empty`로 정했다. (4) 링크 둘은 행동으로 옮기지 않는다(href 유지). (5) 조직 탐색 h2가 없어지는 것과 청크 추정 3.4~3.9KB를 적었다.
- 2026-11-14T13:20:00Z — [unit u31-read-robustness] 요청자 답으로 요구가 바뀌었다(functional-spec.md 2절). 처음 Q1~Q3에서 요청자는 "크기·시간과 상관없이 결국 다 읽고, 오래 걸리면 진행 막대, 못 읽은 곳은 눌러서 읽기"를 원했다. 이어진 Q5~Q10 답은 다음과 같다. (1) 시간 초과를 "10초 진척 없음"으로 바꾸고, 10초에 먼저 화면을 바꾼 뒤 이어 읽는다. (2) 감사 파일은 4 MiB 조각으로 끝까지 읽고 `over-cap`은 만들지 않는다. (3) 64 MiB를 넘는 파일만 빼고 설정에서 [이 파일 읽기]로 읽는다. (4) 실제 모드 디스크 읽기 캐시를 두고, 켜자마자 오래됨으로 보이며, [읽기 캐시 지우기]를 둔다. (5) 모두 U31에 둔다(M → L). 이 가운데 디스크 캐시는 인셉션에 없던 새 요구다.
- 2026-11-14T13:45:00Z — [unit u31-read-robustness] 자문 검토가 NOT-READY였다(Major 4·Minor 7). 판정 뒤 모두 문서에 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 출처별 결과 전달과 상태: 읽기 손잡이, 상태 표 여섯 경우, 스냅샷이 계산하는 partial, `SourceStatus` reading.
  - (2) 이어 읽기 생애: 세대·중단·늦은 결과 버림, 맨 위 catch, 교체는 동기 함수 한 곳, 출처별 캐시 쓰기 줄, 같은 틱 순서.
  - (3) 캐시: JSON 변환 규칙, 깊은 검증, 출처당 64 MiB, 바뀜 판정, 원자 쓰기, 시작 순서.
  - (4) 요구 변경을 인셉션 문서에 적었다. requirements FR7.2~7.4를 고치고 FR7.6을 새로 넣었다. stories는 AC7.2.1·7.3.1·7.3.4를 고치고, AC7.2.3·7.3.5와 US7.5(AC7.5.1~7.5.4)를 넣었다. story-map에 US7.5 행, unit-of-work에 U31 L을 적었다. C57에도 변경을 적었다. traceability는 새 AC로 BR315를 잇고 `reverse`를 지웠다.
  - Minor: 허락의 크기 묶음(2배)과 512 MiB 절대 상한, 줄 4 MiB 상한과 조각 상태, 조각별 임시 커서, no-open 경로의 inode와 캐시 커서의 첫 검증, 같은 틱 순서, 모든 GET 경로 계약 시험, 로그 규칙 넓힘(BR318.2), 설정 부분 이름과 정확 일치.
- 2026-11-15T08:10:00Z — [unit u39-screens-shell-dashboard] 자문 검토가 NOT-READY였다(Major 7·Minor 8). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 단위마다 상단 표시줄 항목이 하나뿐이었다. 그래서 registry에 `topBarItems`를 더했다(BR391.6). U7 정보 아이콘은 그 순서 16이다.
  - (2) fitHeight는 Table과 감싸는 요소 때문에 걸리지 않는다. 두 칸을 늘이지 않고 위쪽만 맞춘다. 높이 차이는 각 칸의 첫 바깥 부품으로 잰다.
  - (3) Grid의 경계는 912px이다. 나란히 서는 폭을 912px로 고쳤다.
  - (4) 한 줄 보장 아래 끝을 900px로 올렸다. 영어·전환 실패·읽지 못한 기록이 겹치는 경우의 폭을 어림했고, 줄이는 순서 셋을 정했다. 1024px 넓은 모양은 전환 실패 중에 글자 대신 [설정] 배지를 쓴다.
  - (5) 정보 아이콘은 띠 토큰 색의 날 단추 안에 `Icon`(currentColor)을 둔다.
  - (6) 시연 장면 1은 조직 목록을 강조한다. 새 ko·en 문구를 정했다.
  - (7) 대시보드 준비 신호를 `dashboard-org-table`로 바꾸고, 옮길 시험 표를 파일 단위로 넓혔다. 히어로 표 포커스 단언도 옮기는 방법을 정했다.
  - Minor: Alert는 본문 맨 위에 그린다(notifications 칸은 이동 경로 위). 닫기 이름 키, 포커스 목적지, 메모리 닫힘은 `GuideProvider`다. 영어 문구는 기존 키를 쓴다. 메뉴 체크 하나의 이유, 링크 밖 배지, 두 줄까지 넘어가는 줄을 정했다. 요약 줄 숫자 셋이 첫 화면에서 빠진다는 것을 적었다. 진입 목록을 두었고, U39 경계에 web-u2·web-u4를 더했다(unit-of-work 변경 메모).
  - 요약 줄 숫자 셋(팀·진행 중·미분류)은 Q3을 물을 때 근거로 든 문장이 틀렸다. 그래서 요청자에게 알린다.
- 2026-11-15T04:00:00Z — [unit u33-briefing-thread] 자문 검토가 NOT-READY였다(Major 3·Minor 7). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 시 단위 내림만으로는 해시가 안정되지 않았다. 사실마다 다른 분에 바뀌고, 특이점 증거가 15분마다 바뀌었다. 요청자에게 Q5를 더 물었고 A로 정했다. 시간 값과 특이점 판정을 모두 정시 기준 시각에서 다시 계산하고, 특이점의 시간 증거는 싣지 않는다. U32 서비스에 기준 시각 인자를 더한다.
  - (2) 작업 색인은 (범위, 언어)마다 하나다. 데이터가 바뀌어도 합류한다.
  - (3) 숫자 규칙 표를 4.6절에 원본으로 적었다. 라벨 가리기, hours↔days, 만·천·k, 범위, 시각, 버전, 부호, "15일"을 다룬다.
  - Minor 반영:
    - 계약 C50·C56과 스토리 AC3.2.2·3.4.2에 변경 메모를 남김
    - 안건 3~5로 계약에 맞춤
    - 디스크 색인·깨진 파일 삭제·임시 파일, keyId는 JSON 직렬화
    - 검사 순서표와 regenerateAllowed
    - 감시 시간 timeoutMs + 5초와 게으른 정리
    - 판정 배지의 한계 문구와 모두 버림에서 숨김
    - 가짜 두 방식과 fake 표기
    - Bedrock 허용 파일 확정과 동적 가져오기
    - GET·POST 검사표
- 2026-11-16T07:10:00Z — [unit u41-screens-reports-cost] 자문 검토가 NOT-READY였다(Major 3·Minor 8). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 내보내기 상태는 요약 탭에 둔다. 페이지 머리에는 자리만 두고 포털로 그린다. 자리가 없으면 지금 자리에 그린다. 탭·상태별 표를 두었고, 다른 탭에서는 그리지 않는다.
  - (2) 비중 표를 청크 안에 두면 `unpriced-only`·청크 실패에서 닿을 수 없다. 그래서 컨테이너 틀·토글·비중 표는 진입에, 도넛·선만 청크에 둔다. 상태 × 컨테이너 표를 두었다. `ShareBars`는 embedded이고 제목은 하나다. Grid 경계는 s다.
  - (3) 순위 표는 순위 · 인텐트(맥락은 보조 줄) · 비중 · 비용이다. 고정 열 2와 쪽 넘기기는 그대로다. 비중 글자는 소수 한 자리이고, <0.1%와 —를 쓰는 경우를 정했다.
  - Minor:
    - 레인 색은 사람 1~8과 auto뿐이다. 그래서 글자 색 변수는 아홉이다.
    - 빈 단계는 null이고 범례 글자는 "해당 없음"이다. 포커스 줄을 두고, title은 aria-hidden 채움에 단다. 히트맵 머리는 h2이고, 상태에 따라 토글이 없다.
    - 스켈레톤 `minColumnWidth`를 맞췄다. 알림 줄은 페이지 머리에 둔다. PDF 그림 모양이 바뀌는 해석과 60%의 엄격한 해석을 적었다.
    - `<synthetic>`의 적용 자리를 좁히고, 증거는 시험으로 한다. unit-of-work U41 경계에 web-u4·web-u7·app-shell을 더했다.
- 2026-11-16T03:10:00Z — [unit u40-screens-intent-detail] 자문 검토가 NOT-READY였다(Major 3·Minor 9). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) KPI 줄 배치: `ColumnLayout text-grid columns={칸 수}`는 4열을 넘으면 폭이 정해지지 않았다. `minColumnWidth={160}`을 더해 1440px 한 줄, 좁으면 줄넘김으로 정했다.
  - (2) 칸 수와 상태: 지렛대·추적 부품이 값이 없으면 `null`을 돌려 칸이 사라졌다. 칸 수를 등록으로 정하고, 칸마다 불러오는 중·없음·실패 표를 두었다(BR402.7). 숫자 자리에는 숫자나 "—"만 둔다.
  - (3) 추적 칸: 한 문장 메시지를 숫자 + 보조 줄 두 줄로 나누고 새 키 셋을 정했다. `u9.summary.text`는 `tree-model.ts`도 써서 사용처가 남으면 둔다.
  - Minor: 시험 이전 표에 파일 여덟을 더했다. 4.1 그림을 고쳤다(진행 중 인텐트는 단계 이름, 완료만 n/m). 머리 높이는 카드만, 135px 고정으로 판정한다. 단계 띠는 좁으면 줄넘김하고, 맞춤 함수는 app-shell 공용 `phase-progress.ts`로 옮겨 U4 간트와 함께 쓴다(PATH_TARGETS 69 → 70). 보이는 부분은 `aria-hidden`이다. 피드 머리는 `Box fontWeight="normal"` + CSS grid다. MetricCard 단위는 body·normal이다. 범례에 기타 항목을 두었다. 눈금은 날짜가 바뀌면 날짜+시각이고 겹침은 기존 폭 어림으로 판정한다. 진입이 넘칠 때 줄일 거리를 적었다. unit-of-work 표의 StageStrip을 PhaseStrip으로 고치고 경계를 더했다.
  - Q1을 물을 때 든 근거("현재 단계 칸이 끝난 단계 n/m을 보인다")는 완료 인텐트에만 맞다. 진행 중 인텐트는 지금 단계 이름을 보인다. 요청자에게 알린다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T06:50:00Z — [unit u41-screens-reports-cost] 요청자 답은 Q1~Q4 모두 A다.
  - Q1: 히트맵 단계는 최댓값을 다섯으로 나눈다.
  - Q2: AC9.7.5의 "이웃 단계 3:1"은 만들 수 없다(243배 필요). 그래서 모든 단계를 배경과 3:1 이상, 이웃 단계끼리 1.3:1 이상으로 읽는다. 후보 색은 `node -e`로 쟀다.
  - Q3: 그래프 점 글자는 크기를 그대로 두고 색만 고른다.
  - Q4: 순위 표에 비중 막대를 더한다.
  - 목업과 다른 점이 둘이다. 보고 순서는 그대로 둔다. 기간 요약은 내보내는 영역 안이라, 순서를 바꾸면 결과 파일이 바뀐다. 비용 차트는 컨테이너 셋으로 나눈다. 조사에서 나온 것도 있다. "+3366%"(U38)와 비용 간격(U37)은 이미 고쳐져 있었다. 기간 요약의 `columns={5}`는 Cloudscape가 받지 않는 값이라 숫자 크기가 흔들렸다.
- 2026-11-16T02:00:00Z — [unit u40-screens-intent-detail] 요청자 답은 Q1 A, Q2 C, Q3 A다.
  - Q1 A: 머리 칸은 지금 넷(상태·플랜·현재 단계·시작)이다.
  - Q2 C: 참여자는 사람 결정 칸의 보조 줄이다.
  - Q3 A: 그래프 세로 점선을 없애고 라벨 줄 눈금만 둔다.
  - 조사에서 스타일 가이드 관찰과 다른 점이 나왔다. 간트 막대는 이미 20px, 범례는 12px, 추적 줄은 32px이다.
  - 머리는 U1 부품이고 조직 탐색 상세 판과 함께 쓴다. 그래서 U40 경계에 web-u1·U6·U9·U10·app-shell MetricCard를 더한다(unit-of-work 변경 메모).
  - MetricCard 숫자 크기는 선택 속성으로만 바꾼다. 대시보드 "자세한 숫자"의 display 크기는 Build and Test 캡처 점검 목록으로 넘긴다.
- 2026-11-15T07:40:00Z — [unit u39-screens-shell-dashboard] 요청자 답은 Q1~Q3 모두 A다. 닫은 기록은 localStorage, 자세한 숫자는 히어로 바로 아래, 요약 줄은 없애고 링크는 조직 목록 머리로 옮긴다.
  - 목업과 다른 점이 여섯이다(functional-spec 2절).
  - 그 가운데 판단이 큰 것은 둘이다. 하나는 좁은 표시줄에서도 전환 중·실패 표시를 표시줄에 남기는 것이다. 메뉴 안에 두면 결과가 안 보인다. 다른 하나는 한 줄 보장의 아래 끝을 768px로 잡은 것이다.
  - 상단 표시줄 폭 판단은 JS 훅 하나로만 한다. CSS 미디어 질의와 둘이 어긋나지 않게 하려는 것이다.
  - e2e 서버가 `ATLAS_DEMO_SELF=off`라 샘플 안내 e2e는 `page.route`로 띄워야 한다.
- 2026-11-15T02:10:00Z — [unit u33-briefing-thread] 시간 사실을 시 단위 정수로 내렸다(BR331.4). 열린 단계의 경과가 분마다 자라 5분 다시 읽기마다 해시가 바뀌면 ADR-005의 통과 조건(같은 내용이면 다시 부르지 않음)을 지킬 수 없다. 한 시간 경계를 넘는 순간에는 새로 만든다. 스페이스 범위에는 가치 지표가 없다(U10에 스페이스 범위 없음). 거버넌스는 하나의 판정 값이 없어 버전 낡음과 끊긴 링크 수만 싣는다. 사람 사실은 U33에서 만들지 않고 U34가 가명과 함께 더한다.
- 2026-11-14T13:20:00Z — [unit u31-read-robustness] 이어 읽기에는 전체 시간 상한을 두지 않았다(요청자 "오래 걸리더라도"). 멈춘 읽기는 "10초 진척 없음"으로 잡힌다. 큰 출처 하나가 다른 출처의 새 데이터를 막지 않게, 이어 읽는 출처는 다음 다시 읽기에서 건너뛴다. 스냅샷은 늘 출처별 최근 결과 표로 만든다. 그래서 모두 실패한 경우도 같은 규칙이 되었다. 지금의 "이전 스냅샷 그대로" 경로가 바뀐다(BR311.7).
- 2026-11-13T09:30:00Z — [unit u32-anomalies] 샘플 모드에서 보이는 종류는 넷이다. 결정 대기, 오래 머문 단계, 추적 끊김, 실명 없는 승인이다. 고정 시각과 진행 중 인텐트만 계산하는 규칙 때문에 나머지 넷(긴 대기, 반복 R, 비용, 지적)은 데모에서 0건이고, 이 넷은 단위 시험 고정 입력으로만 확인한다. 데모 감사 기록을 고쳐 여덟 종류를 다 보이게 하면 기존 데모 수치 시험이 많이 바뀐다. 그래서 하지 않았다.
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 재시도 루프가 요구사항 추정(약 9벌)보다 많은 20곳이었다. snapshotId가 아니라 데이터 모드 거울을 기다리는 u3·u6의 루프(V3)도 같은 모양이라 함께 옮기기로 했다. 범위를 줄이려면 코드 계획 승인 때 V3를 뺄 수 있다고 functional-spec에 적었다.
- 2026-11-13T00:10:00Z — [unit u37-style-foundation] 새 색·토큰 변수 약 62개를 정의하면 진입 CSS gzip이 약 +445B 는다(로컬 흉내). 날 값 교체까지 더하면 +450~600B로, 여유 617B에 닿거나 넘을 수 있다. 줄이는 방법은 두 가지로 정했다. 두 모드에서 같은 값은 한 번만 정의하고, 넘치면 의사결정 그래프를 지연 청크로 뺀다. 지연 청크 CSS에 색을 두는 길은 두 파일 규칙과 부딪쳐 버렸다.
- 2026-11-13T06:10:00Z — [unit u38-shared-components] 히어로 틀을 136px로 고정했다. 내용은 132px이다(라벨이 small 16px. Q1을 물을 때는 20px로 셈함). 승인된 상한은 바꾸지 않고, 상태와 상관없이 높이가 같도록 고정 틀을 택했다. 대가로 카드 아래에 4px가 남는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 옮기지 않는 화면 요청 셋(U3 use-request, U8 use-report-request, U9 api)은 인텐트 끝에 deferred-backlog 후보로 적어야 한다.
- 2026-11-12T13:05:00Z — [unit u30-shared-helpers] 검토(READY)가 짚은 것을 뒤 단계로 넘긴다. 루프 수는 실제로 9개 파일 19곳이다(문서의 "10개 파일 20곳"은 u8 두 파일을 따로 센 잘못). useResource가 "key null"과 "기다림"을 구분하지 못한다. U4·U6에 중지·ApiAbortedError 처리가 새로 생기고 U4 공유 키에 `#0`이 붙는다. u7의 시작 시각·로그가 루프 밖에 있다. 새 헬퍼가 진입 묶음에 주는 영향을 재야 한다. C58 문구와 달라진 시그니처는 U32 이후 단위의 FD가 이 단위 기능 명세를 따른다. 모두 코드 계획에서 반영한다.
- 2026-11-13T00:10:00Z — [unit u37-style-foundation] 사람 레인 8색과 모델 4번의 실제 값은 NFR 요구 단계가 U28 조건 (a)~(e)로 실측해 고른다. 진입 묶음 몫과 그래프 지연 분리 여부도 NFR 단계가 Node 22로 정한다. 다음 셋은 다른 단위의 몫이다.
  - 의사결정 그래프 점 안 글자(7·9·11px): U41
  - 알약 모양 조작 요소: U39
  - 절감 카드 display-l: U39
- 2026-11-13T06:10:00Z — [unit u38-shared-components] NFR 단계로 넘긴다. 진입 묶음에 새 부품 다섯과 문구 약 15쌍이 들어간다(여유 7,579B). 엷은 판 hex 계산 방식과 글자 색 대비 최솟값을 굳힌다. 특이점·거버넌스 심각도 배지는 두 무게 표에서 뺐다(가정). Build and Test 캡처 때 요청자 확인이 필요하다.
- 2026-11-14T13:20:00Z — [unit u31-read-robustness] NFR 단계로 넘긴다. (1) 디스크 캐시의 보안 판단을 확인한다. 캐시는 사람 이름·결정이 담긴 읽은 결과를 앱 데이터 폴더(0700/0600)에 둔다. (2) `uncaughtException` 로그(지금 name·message)를 거부 로그와 같은 규칙으로 맞출지 정한다. (3) 진입 묶음 몫을 정한다. 알림 둘과 설정 단추 둘이 진입에 들어가고, 지금 여유는 Node 22 기준 4,692B다. (4) 이어 읽기 시험의 시간 흔들림을 막는다. 가짜 시계로 잰다. (5) 큰 감사 파일을 시험할 방법을 정한다. 희소 파일과 가짜 stat 가운데 고른다.
- 2026-11-14T08:55:00Z — [unit u46-empty-states] NFR 단계로 넘긴다. 진입 몫 목표(약 +900B, U38 뒤 여유 4,820B)를 정한다. `empty-states` 청크가 한도 4,096B에 가까우면(추정 3.4~3.9KB), 문구를 줄일지 한도를 요청자와 고칠지 정한다.
