# 전달 계획 질문 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U22~U29 DAG)·`unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`(C40~C47), `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`(Must 1~6·12, Should 7~9, Could 10~11), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md`, `inception/practices-discovery/team-practices.md`.
>
> 팀 방식이 이미 정한 것은 묻지 않는다: **Bolt**(한 작업 단위를 Construction 단계들로 한 번 통과시키는 전달 조각)는 **1 Bolt = 1 단위**(U15~U21 선례 — 커밋 이력과 1:1), 실행은 **직렬**(main 직접 커밋 + 단위마다 `npm run verify`), 걷는 뼈대 없음(classic·기존 앱), **외부 의존 없음**(전부 이 저장소·로컬). 아래 2개만 사람의 가치 판단이 필요하다.

## Questions

## Q1. [전달] Bolt 순서 — DAG가 허용하는 경로 중 어느 길로 갈까요?

DAG 제약: U24·U25는 U22+U23 뒤, U28은 U22 뒤, U29는 U23+U24 뒤. U26·U27은 아무 데나.

A. **기반 먼저 + 가치순(Must 먼저)**: U22(부품) → U23(서버) → U24(대시보드 — 가치 주장의 중심) → U25(보고·히어로 칩) → U26(추적 도입 전) → U27(피드·그래프) → U28(색·빈 상태) → U29(Could, 마지막·생략 가능). Must 여섯이 앞에 모이고, 일정이 밀리면 Should·Could가 뒤에서 빠진다 — 요청자 우선순위 그대로.
B. 위험 먼저: U23(수식 FD 확정이 걸린 가장 큰 단위)을 맨 앞에, U22를 다음에 — 가장 불확실한 것을 먼저 떨어뜨림. 이후 A와 동일.
C. 독립 단위 먼저: U26·U27(의존 없음)을 앞에 — 빨리 끝나는 것부터. Must인 가치 조각이 뒤로 밀림.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Q2. [전달] 가장 큰 위험(진입 번들 여유 6,220B)의 대응 — U22가 initial 그룹에 칩·빈 상태·형식 함수를 더합니다

A. **U22에서 실측 후 결정**: U22의 verify(번들 검사)가 한도를 넘으면 그 자리에서 지연 분리 — 직전 인텐트의 fix-forward 방식. 작게 더하는 부품이라 넘지 않을 가능성이 큼.
B. 미리 지연 설계: 처음부터 칩·빈 상태를 지연 청크로 — 안전하지만 initial에서 쓰는 히어로·대시보드가 지연 로드를 기다리는 비용.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Assumptions & Open Questions

- [assumption] Construction 진행 방식은 기본값 그대로: 단위-주요(한 단위의 설계→코드→체크포인트를 끝내고 다음 단위), 직렬, 체크포인트 사용. 검증 명령은 별도 질문으로 확정한다.
- [assumption] U29(Could)는 마지막에 두고, 일정 부족·구현 곤란 시 그 지점에서 빼고 deferred-backlog에 남긴다(Units Q2 A).
- [assumption] 담당은 전부 AI(aidlc-developer-agent) — 1인 개발, 팀 구성 단계 없음(classic).
