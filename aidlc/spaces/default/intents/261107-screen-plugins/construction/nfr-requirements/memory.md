<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07 — [u18] 화면 전용 단위라 요청자 질문 0건으로 진행: 모든 수치가 team.md·인셉션 NFR·지난 인텐트 값으로 이미 정해져 있고, 인셉션이 이 단계로 넘긴 진입 묶음 한도 조정은 "올리지 않음"으로 결정(ExpandableSection이 이미 묶음에 있어 영향이 작음을 실측으로 확인).
- 2026-11-07 — [u18] produces_kinds에 따라 ui 단위는 performance·security·tech-stack 세 문서만 만든다(scalability·reliability·observability는 service 전용 — 엔진 directive의 produces 목록이 이미 걸러 줌).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-07 — [u18] 검토(NOT-READY, Major 3·Minor 8) 반영: AC3.1.3 측정 정의(NFR1.184 — 라벨·보조 동일, 값 {28,24,20}, 잘림 없음, 스타일 주입으로 세 단계 실행), "공용 카드 하나만" 범위를 value-large 재발 방지로 좁히고 린트 자체 시험 추가(NFR9.181), 저장 없음 확인을 동작 구간 spy로 교정(NFR5.181 — onboarding.ts의 정당한 localStorage 사용 때문에 전면 금지 불가), NFR7 전용 행 신설. 리뷰 파일 판정 줄 형식(`**Verdict:** NOT-READY` 한 줄)을 리뷰어가 두 차례 고쳐 기록함.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u21] 검토(READY, Major 2·Minor 6) 반영: 규모 시험이 쓰는 U8 **가짜 Governance 문에 `view()`만 있어** 새 종류를 열거에 넣으면 루프가 던진다는 것을 코드에서 확인 — 문·가짜·`syntheticWorld()` 확장을 요구로 적고, 가짜 문은 U16 지연 메모를 거치지 않으므로 **첫 요청 실제 비용은 실제 U6 경로에서 U16과 같은 한도(cold 1,000ms·warm 300ms·4MB)로 재는 NFR1.218을 신설**, `aidlcBuilds` 확인은 /plugins↔확산 교차 순서 시험으로 교체(M-1). 보고 네 탭은 정적 import라 "같은 방식" 선례가 틀렸고 실제 선례는 U16 `governance-plugins`임을 확인 — `vite.config.ts`·`check-bundle.mjs`를 코드 위치에 추가(M-2). 기간 400 선례는 `calc/period.ts` 116~120행으로 근거 확정(m-5), 응답 4MB 상한(m-6), 측정 화면 목록·watchProblems 공용 위치·소유자 기본값·메뉴 항목 기준 교정(m-1~m-4).
- 2026-11-08 — [u17] 검토(READY, Major 2·Minor 5) 반영: `gantt-rows.ts`(207행, 대부분 U11 코드)의 95% 소유자를 더하는 대신 묶기·귀속을 새 순수 파일 둘(`gantt-groups.ts`·`plugin-attribution.ts`)로 분리해 그 둘만 U17 소유로, PATH_TARGETS 29→31(R-1). `meta.pluginStages`는 노드 전부가 아니라 체크리스트·실행 슬러그와 일치하는 노드만 — 단계 그래프는 노드 수 상한이 없고 2 MiB 바이트 상한뿐임을 코드에서 확인(R-2, NFR1.177 신설). 서버 귀속에는 시간 한도 대신 호출 횟수 확인(R-3), 귀속 입력 경로 명시(R-4), U4→U6 경계 시험은 기존 것으로 충분해 추가 없음(R-5), 플러그인 색은 SEMANTIC_MEANINGS 표에 한 줄로 더해 기존 3:1 시험이 걸리게(R-6), 열린 항목 5개를 tech-stack-decisions 한곳에 모음(R-7).
- 2026-11-07 — [u18] 펼침 동작에 시간 목표를 두지 않음: 받아 둔 값의 클라이언트 렌더뿐이라 측정 시험은 CI에서 흔들릴 위험만 더한다(team.md 시간 제한 시험 규칙). 대신 "펼침 시 네트워크 요청 0건"을 확인 가능한 요구로 적음(NFR1.182).
- 2026-11-07 — [u18] PATH_TARGETS에 MetricCard.tsx만 더하고 HeroMetricCard는 제외: 일곱 상태 시험을 U8·U12가 나눠 가져 소유 단위 조건(자기 시험만으로 경로 전체)을 못 채운다(team.md 소유 단위 규칙).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-07 — [u19] 질문 0건으로 진행(수치 전부 인셉션 NFR1·team.md 기존 값). 패널 1초는 새 시간 측정 시험 대신 기존 방식의 끝-끝 대기 한도로 확인(NFR1.191). 진입 묶음 여유 977B라 ExplorerDetailPanel 지연 묶음을 요구로 확정(NFR10.191), explorer-panel-state.ts를 PATH_TARGETS 소유 경로로 추가(25→26, NFR9.192).
