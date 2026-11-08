<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07 — [u19] 요청자 질문 0건: 열린 결정 두 가지 중 패널 우선 규칙은 시안 Q1 A가 이미 정했고, AC1.3.2의 키는 interaction-spec 후보(F6)를 그대로 확정(기술 선택). ui 단위라 rules.md 대신 functional-spec 안의 yaml 규칙 블록(BR119~BR122)이 원본.
- 2026-11-07 — [u19] scenes.ts의 둘째 인자 `act`는 역할(RoleId)이 아니라 장면 묶음 이름임을 코드에서 확인 — 역할 상자 제거(FR14)가 8장면에 영향 없음(BR122.2).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-07 — [u19] 시안 1.1절의 인텐트 "핵심 숫자(경과·사람 차례·비용)"를 패널에 넣지 않기로 함: AC1.1.5의 확정 목록에 없고 지난 화면 머리(IntentDetailHeader)에도 없는 값이라 "같은 값" 원칙과 충돌(검토 M1). 전체 상세 보기 링크가 그 숫자로 이끔.
- 2026-11-07 — [u19] 검토(NOT-READY, Major 4·Minor 6) 반영: 패널 필드·출처 표(진행 중 수는 기존 status=in-flight 질의의 meta.page.total — 범위당 요청 1개 추가), 가이드 running을 패널 열림과 분리 + 닫기·대체 규칙(BR121.5 신설), 사용자 선택은 open('u1-explorer') 직접 호출·이력 복원은 가이드를 가로채지 않음, web-u1 공유 저장(useSyncExternalStore)으로 패널·useAvailable 데이터 경로 확정, RoleId 공유 타입 삭제 확정(서버 미사용).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u20] 검토(NOT-READY, Major 4·Minor 6) 반영: 판정 불리언을 index.ts의 자기 캐시 기록 네 경로에 싣는 배관과 경로 기준·200개 상한 경계를 규칙화(M1), traceState는 서버가 항상 채우고 routes.test의 정확 일치 단언 2곳을 "필수 전부·순서 + 선택 필드 허용"으로 값만 이동(M2), 줄 클릭=펼침·이동은 링크로 분리하고 AC1.4.2 단언 이동(M3), not-yet 표면별 표시 단일 표(목록 비율 열 문구 포함 — FR7.3의 "상위 FR 0/8" 바로 그 자리, M4). 샘플 261020-refund-automation이 not-yet 사례임을 확인(샘플 불변 유지).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-08 — [u21] 요청자 결정 3건(메시지 ba5edf89): Q1 A 표 안에서만 가로 스크롤(열 6개 유지), Q2 A 쓰는 (조직,플러그인) 쌍만, Q3 A 콘솔 오류만 0건 기준. 검토(NOT-READY, Critical 1·Major 2·Minor 3) 반영: **확인 불가 프로젝트는 `enabled[]`가 항상 빈 배열**(u6-governance는 판정 가능한 칸에서만 enabled를 채움)이어서 "쓰는 쌍만"으로는 AC10.1.2와 시안의 "조직 없음" 줄이 영원히 안 나옴 — 판정 가능 0인 조직은 C34 열 목록대로 한 줄씩 내는 분기를 더함(R-1). 기간은 지금 코드 선례대로 유효한 날짜여도 400(R-2), 사이드바 경계는 시안 10절의 1600으로 확정 + U18 900×900 시험을 위험 항목으로(R-3), 실제 문구는 "마지막 읽기"이고 메뉴 항목은 열렸을 때만 DOM에 있음(R-4), 퍼센트·조직 이름 대체값·decisions.view 건너뜀·가짜 문 갱신(R-5), 900px 기준선 선측정·watchProblems 공용화(R-6).
- 2026-11-08 — [u17] 요청자 결정 2건(메시지 367e3ce7): Q1 A 페이즈 모름 행은 맨 끝 "기타" 묶음, Q2 A 다섯 페이즈 밖의 노드 phase도 같은 묶음. 검토(READY, Major 1·Minor 5) 반영: 계획된 플러그인 단계가 지금 간트에 없는 행임을 코드에서 확인하고(실행 없는 단계는 buildGanttRows가 버림) 시안 7절을 따라 **막대 없는 행**으로 되살리되 귀속이 있는 단계만으로 한정(그 밖 계획 단계는 불변 — R-1, BR130.6 신설), 묶음은 새 행 종류가 아니라 `GanttModel.groups`로 두어 GanttRow·axisOf를 건드리지 않음(R-4), 경과 합은 stage·head 행만(R-2), 접어도 축 불변·숨은 행은 키보드에서 빠짐(R-3), 간트 행을 읽는 e2e는 detail-tabs.spec.ts 하나임을 grep으로 교정(R-5).
- 2026-11-08 — [u16] 요청자 결정 2건(메시지 60ae73e0): Q1 A 같은 이름 플러그인이 카탈로그에 둘 이상이면 저작 버전 모름(버전 다름 미판정), Q2 A source-changed 판정 안 함. 검토(NOT-READY, Major 4·Minor 9) 반영: 열거 소비처를 실제 파일(format.ts·index.ts·org-comparison.ts·시험 2곳)로 교정하고 U9 status-meaning.ts 제외(M1), 쿼리 없는 unknownByReason은 네 키 유지 + record-unreadable은 kind=aidlc 전용·캡처 비교 회귀(M2), 탭 id aidlc/status/internal/versions + 지난 사내 도구 적용 표는 internal 탭의 u6-internal-status-table로 내용째 이동(M3 — 시안 4.2 우선), AI-DLC 판정은 같은 캐시 슬롯의 분리 필드(사내 도구 배열 불변 — org-comparison 보호, M4).
