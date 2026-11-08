<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-07 — [u18] 검토(NOT-READY, Major 1·Minor 6) 반영: 문턱값을 도출식 W(F)(최장 합격 값의 실측 폭 + 여백)로 바꾸고 경계 폭 탐침 시험(W(28)−1·W(24)−1·W(20), page.evaluate 탐침 노드)을 설계에 추가(M1); 측정 전 펼침·폭>0 단언(m4); ESLint 선택자 1개로 축소·866행 기존 visual 블록에 off 추가·자체 시험은 실제 설정을 읽는 ESLint 클래스(m1~m3); testids.root 위치와 교체 4곳 자리 분류(m5); NFR6 N/A 근거를 설계 추적표 notes로 연결(m6).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u16] 검토(READY, Major 2·Minor 5) 반영: aidlc 판정을 슬롯 채움이 아니라 첫 aidlc 요청 때 만드는 지연 메모 필드로(키별 Promise 공유, 슬롯 버림 공유 — 쿼리 없는 cold 경로 불변, M-1), 판정 파일은 `rules/**` 소유 글롭 밖 `adoption/judge.ts`(u6 단독 95% 집계 보호, M-2 (a)). 소수점: 측정식 heapUsed+arrayBuffers·값 인턴(m-1), 청크 폴더 `plugins-tabs/` + 진입 공유 모듈 목록(m-2), fixture 선택 파라미터·entries 50·폴더 200≠열 200·pluginFolders 없음 경계(m-3), 해시 불변은 server 시험·라우트는 실제 등록물(m-4), 증명 시험 파일명 명시(m-5).
- 2026-11-07 — [u18] 접힌 영역을 지연 마운트하지 않고 DOM에 둠(ExpandableSection 기본): 9개 글자 카드라 렌더 비용이 무시 가능하고 펼침이 즉시이며, 중복 문제는 보이는 요소 기준 단언으로 이미 풀림 — 복잡도를 더하지 않는 선택.
- 2026-11-07 — [u18] 컨테이너를 카드 자신이 아니라 바깥 래퍼(.atlas-metric-box)로 둠: container-type의 크기 포함이 인라인 배치에서 폭 0 붕괴를 일으키는 것을 피함(검토 m7 반영). 문턱값 220px·170px는 제안값으로 적고 확정은 코드 생성의 chromium 실측에 맡김.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-07 — [u19] 검토(NOT-READY, Major 3·Minor 5) 반영: pageSize 가정 폐기(서버 /intents 스키마가 page만 허용 — status는 이미 허용돼 IntentQuery 클라이언트 확장만 필요), explorer-panel 이름 청크 + CHART_CHUNKS 등록(이름 없는 자동 분할엔 검사가 안 붙음), 패널 전용 요청 훅(reportError 미호출)과 ExplorerPanelBoundary(청크 실패 격리), 1초 단언을 첫 로드·데운 상태 두 시험으로 분리, 공유 저장 비움 규칙, PATH_TARGETS 26/27 규칙.
