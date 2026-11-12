<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] FR8.1의 "쌍둥이 두 쌍" 중 LazyCostCharts ↔ ReportChartsSlot은 데이터 요청이 아니라 지연 청크 자리라, useResource 대신 공용 LazyPlace로 모으는 것으로 읽었다. 대상 목록은 그대로이고 모으는 도구만 맞췄다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 계약 C58의 gather → compute 시그니처 대신 "한 번의 시도 함수 + 정책(오류 만들기)" 모양으로 정했다. 재시도 루프가 다섯 모양(V1~V5)이라 C58 모양으로는 동작을 그대로 두고 옮길 수 없다. C58이 정확한 모양을 FD에 맡겼고, 계약 검토 R-07도 이것으로 닫는다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 재시도 루프가 요구사항 추정(약 9벌)보다 많은 20곳이었다. snapshotId가 아니라 데이터 모드 거울을 기다리는 u3·u6의 루프(V3)도 같은 모양이라 함께 옮기기로 했다. 범위를 줄이려면 코드 계획 승인 때 V3를 뺄 수 있다고 functional-spec에 적었다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:00:00Z — [unit u30-shared-helpers] 옮기지 않는 화면 요청 셋(U3 use-request, U8 use-report-request, U9 api)은 인텐트 끝에 deferred-backlog 후보로 적어야 한다.
- 2026-11-12T13:05:00Z — [unit u30-shared-helpers] 검토(READY)가 짚은 것을 뒤 단계로 넘긴다. 루프 수는 실제로 9개 파일 19곳이다(문서의 "10개 파일 20곳"은 u8 두 파일을 따로 센 잘못). useResource가 "key null"과 "기다림"을 구분하지 못한다. U4·U6에 중지·ApiAbortedError 처리가 새로 생기고 U4 공유 키에 `#0`이 붙는다. u7의 시작 시각·로그가 루프 밖에 있다. 새 헬퍼가 진입 묶음에 주는 영향을 재야 한다. C58 문구와 달라진 시그니처는 U32 이후 단위의 FD가 이 단위 기능 명세를 따른다. 모두 코드 계획에서 반영한다.
