<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] FR8.1의 "쌍둥이 두 쌍" 중 LazyCostCharts ↔ ReportChartsSlot은 데이터 요청이 아니라 지연 청크 자리라, useResource 대신 공용 LazyPlace로 모으는 것으로 읽었다. 대상 목록은 그대로이고 모으는 도구만 맞췄다.
- 2026-11-12T14:50:00Z — [unit u37-style-foundation] AC5.1.1의 "글자 7단계"는 변수 넷(display·metric·body·small)과 Cloudscape 머리 셋(h1·h2·h3)으로 읽었다. 스타일 가이드 2.2 표가 그렇게 적혀 있고, 검토도 맞다고 했다.
- 2026-11-12T14:50:00Z — [unit u37-style-foundation] 종류가 ui라 entities.md는 없다. 대신 rules.md(BR371~BR376)를 두었다. 직전 인텐트의 ui 단위(U24·U25)도 그렇게 했다.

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

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-13T09:30:00Z — [unit u32-anomalies] 샘플 모드에서 보이는 종류는 넷이다. 결정 대기, 오래 머문 단계, 추적 끊김, 실명 없는 승인이다. 고정 시각과 진행 중 인텐트만 계산하는 규칙 때문에 나머지 넷(긴 대기, 반복 R, 비용, 지적)은 데모에서 0건이고, 이 넷은 단위 시험 고정 입력으로만 확인한다. 데모 감사 기록을 고쳐 여덟 종류를 다 보이게 하면 기존 데모 수치 시험이 많이 바뀐다. 그래서 하지 않았다.
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 재시도 루프가 요구사항 추정(약 9벌)보다 많은 20곳이었다. snapshotId가 아니라 데이터 모드 거울을 기다리는 u3·u6의 루프(V3)도 같은 모양이라 함께 옮기기로 했다. 범위를 줄이려면 코드 계획 승인 때 V3를 뺄 수 있다고 functional-spec에 적었다.
- 2026-11-13T00:10:00Z — [unit u37-style-foundation] 새 색·토큰 변수 약 62개를 정의하면 진입 CSS gzip이 약 +445B 는다(로컬 흉내). 날 값 교체까지 더하면 +450~600B로, 여유 617B에 닿거나 넘을 수 있다. 줄이는 방법은 두 가지로 정했다. 두 모드에서 같은 값은 한 번만 정의하고, 넘치면 의사결정 그래프를 지연 청크로 뺀다. 지연 청크 CSS에 색을 두는 길은 두 파일 규칙과 부딪쳐 버렸다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 옮기지 않는 화면 요청 셋(U3 use-request, U8 use-report-request, U9 api)은 인텐트 끝에 deferred-backlog 후보로 적어야 한다.
- 2026-11-12T13:05:00Z — [unit u30-shared-helpers] 검토(READY)가 짚은 것을 뒤 단계로 넘긴다. 루프 수는 실제로 9개 파일 19곳이다(문서의 "10개 파일 20곳"은 u8 두 파일을 따로 센 잘못). useResource가 "key null"과 "기다림"을 구분하지 못한다. U4·U6에 중지·ApiAbortedError 처리가 새로 생기고 U4 공유 키에 `#0`이 붙는다. u7의 시작 시각·로그가 루프 밖에 있다. 새 헬퍼가 진입 묶음에 주는 영향을 재야 한다. C58 문구와 달라진 시그니처는 U32 이후 단위의 FD가 이 단위 기능 명세를 따른다. 모두 코드 계획에서 반영한다.
- 2026-11-13T00:10:00Z — [unit u37-style-foundation] 사람 레인 8색과 모델 4번의 실제 값은 NFR 요구 단계가 U28 조건 (a)~(e)로 실측해 고른다. 진입 묶음 몫과 그래프 지연 분리 여부도 NFR 단계가 Node 22로 정한다. 다음 셋은 다른 단위의 몫이다.
  - 의사결정 그래프 점 안 글자(7·9·11px): U41
  - 알약 모양 조작 요소: U39
  - 절감 카드 display-l: U39
