# 기능 설계 질문 — u29-test-metrics

> 입력: `inception/units-generation/unit-of-work.md`(U29 — Could, 생략 가능, Q2 A), `inception/user-stories/stories.md`(US11.1, AC11.1.1~11.1.3), `inception/requirements-analysis/requirements.md`(FR11.1·FR11.2, NFR6), `inception/contract-design/contract-summary.md`(C45, C40 `scale.testMetrics`), 프레임워크 Build and Test 단계 파일(`.claude/aidlc-common/stages/construction/build-and-test.md` — `test-results.md`에 무엇을 적는지), 저장소 안의 실제 `test-results.md` 세 개(이 프로젝트 자신의 기록 — 데모 데이터 아님, 사내 데이터 아님).

## Questions

## Q1. U29(시험 수·커버리지 읽기)를 이번 인텐트에서 구현할까요, 미룰까요? (AC11.1.3 — 설계 단계가 근거와 함께 제안하고 요청자가 정함)

> **근거(실측)**: 프레임워크는 `test-results.md`의 모양을 정하지 않는다. Build and Test 단계 파일은 "명령·종료 코드·보고를 적는다"고만 하고 표 머리글이나 낱말을 정하지 않는다. 그래서 같은 프로젝트·같은 에이전트가 쓴 세 기록도 모양이 다 다르다.
>
> | 기록 | 전체 시험 수가 있는 곳 | 줄 커버리지가 있는 곳 |
> |---|---|---|
> | `261029-org-aidlc-dashboard` | `npm test` 행: "142 파일, 801 통과" | 같은 행: "줄 95.93%" |
> | `261104-value-visualization` | **`npm run verify` 행**: "Vitest 257 파일 1,457개 통과" (`npm test` 행에는 수가 없다) | `npm test` 행: "줄 96.47%" |
> | `261107-screen-plugins` | `npm test` 행: "**306 파일 1,787개 통과**"(굵게) | 같은 행: "줄 96.74%" |
>
> 같은 파일 안에는 헷갈리는 숫자도 많다. 단위별 행("u1-walking-skeleton … 0 · 84 통과"), 끝-끝 수("끝-끝 92개 통과"), 경로별 줄 커버리지("time-rules 줄 99.41%"), 일부 명령 행("59 파일 346 통과")이 그렇다. 숫자 모양도 "801 통과", "1,457개 통과"처럼 다르다. 사내의 다른 팀 기록은 언어·명령·표가 또 다를 수 있다. 시연 데이터(`demo/workspaces/`)에는 `test-results.md`가 하나도 없어서, 시연 화면에서는 구현해도 보이는 것이 없다(시연에 보이려면 데모 기록을 따로 더해야 한다).

A. (추천) **이번에는 구현하지 않고 미룬다** — U29의 나머지 단계(NFR·코드)를 건너뛰고, Build and Test가 `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`에 "구조화 파일이 생기면"으로 남긴다(FR11.2). 근거는 위 실측 표다. 묶음 몫 +200B는 쓰지 않고 남는다. — 추천 이유: 같은 프로젝트의 기록 셋 중에서도 "같은 행에 수와 커버리지"라는 가장 단순한 규칙이 하나(261104)를 놓칩니다. 다른 팀 기록에서는 더 자주 빠지거나, 단위별 행의 숫자를 잘못 집을 위험이 있습니다. FR11.1이 "보수적으로만"을 요구한 이유가 바로 이것입니다. 시연에서도 보이지 않으니, 이번 인텐트에서 얻는 것이 작습니다. 프레임워크가 시험 결과를 구조화된 파일(예: JSON)로 남기게 되면, 그때 파싱 없이 정확하게 읽을 수 있습니다.
B. **가장 좁은 규칙만 구현한다** — `vitest run --coverage`(또는 `npm test`) 명령이 적힌 표 행 **하나**에서만 "N(개) 통과"와 "줄 N%"를 함께 뽑는다. 둘 다 그 행에 있을 때만 값을 두고, 아니면 값 없음(C45 "함께 있거나 함께 없음"). 실측으로는 셋 중 둘(261029·261107)이 읽히고 261104는 조용히 빠진다. 데모 기록에 `test-results.md` 몇 개를 더해 시연에서도 보이게 한다. 크기는 S(파서 + 스냅샷 선택 필드 + U23 규모 덧붙임 + U24 자리 두 곳의 조각), 진입 묶음 +200B 몫 안. 다만 다른 팀 기록에서 얼마나 읽힐지는 알 수 없습니다.
C. **넓은 규칙으로 구현한다** — 파일 전체에서 가장 큰 "N 통과"와 "줄 N%"를 찾는다. 셋 다 읽히지만, 끝-끝 수나 다른 명령의 수를 잘못 집을 수 있어 FR11.1의 "보수적으로만"과 맞지 않습니다.
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 세 `test-results.md`는 이 프로젝트 자신의 AI-DLC 기록이고 이미 저장소에 커밋되어 있다. 위 표는 그 파일의 문장을 그대로 인용했다(사내 데이터 아님).
