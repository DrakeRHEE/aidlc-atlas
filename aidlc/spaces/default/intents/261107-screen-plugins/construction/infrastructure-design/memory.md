<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07 — [u18] 화면 전용 단위라 새 인프라 없음. 검토 READY(Minor 6) 반영: vitest include 편집(web `.test.tsx` + server `.test.ts`)과 본 집합 확인을 CI 흐름에 명시, 커밋 전 단계에 Actions 상태 확인·src/server 무변경 확인 추가, check:bundle 역할(한도 검사)과 순증가(수동 기록) 구분, MetricCard.tsx 소유 단위 커버리지 실측을 코드 생성 확인 항목으로 둠.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u17] 검토(READY, Major 0·Minor 6) 반영: 순수 웹 함수 시험을 `.test.ts`로 두고 server include에 `web/**/*.test.ts`를 더해야 어느 프로젝트도 잡지 않는 사각지대가 없음을 확정(m1 — 그대로 두면 그 파일 95% 기준이 실패), vitest-config 시험은 키 순서가 아니라 개수·이름·주석이 바뀜(m2), semantic-colors는 개수 값 변경과 토큰 구별 단언 추가 둘로 구분(m3), `gantt-rows.tsx→ts` 표기 오류 수정(m4), gantt-perf 흔들림은 로컬 3회 측정 기록 뒤 CI에서 한 번이라도 넘으면 한도 대신 perf 그룹 이동(U16 선례와 같은 조치, m5), 추적표에 NFR3.171·3.172·6.175·7.172·9.172 추가(m6).
- 2026-11-08 — [u16] 검토(READY, Major 1·Minor 5) 반영: 판정 파일이 `rules/**` 밖으로 가며 시계 읽기 금지 린트에서 빠지는 문제 — `eslint.config.js`의 해당 블록 files에 `adoption/**/*.ts` 추가 + lint-boundaries 확인 케이스(M1). 시간 한도 시험은 `perf` 그룹에 홀로(server exclude, U15 선례 — m1), 수정 파일 목록에 synth-governance.ts·governance.memory.test.ts 추가(m2), 흐름 표 1행에 규모·메모리 시험 명시(m3), 0b는 vite 그룹+CHART_CHUNKS 임시 한도 등록 뒤 실측(m4), 파일별 전후 단언 수 표를 코드 요약 필수 항목으로(m5).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
