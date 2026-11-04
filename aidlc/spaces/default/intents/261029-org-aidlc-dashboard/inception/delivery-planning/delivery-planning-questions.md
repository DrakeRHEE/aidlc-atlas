# 전달 계획 — 질문

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`·`unit-of-work-story-map.md`(U1~U8과 의존 관계), `inception/contract-design/contract-summary.md`(계약과 열린 질문), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, 팀 작업 방식(`team.md`: 트렁크 기반, Bolt마다 스쿼시 병합, 걷는 뼈대 켬, 로컬 실행), 일정(2026-11-29 무렵 시연, 1인 + AI).
>
> 이 단계는 **Bolt**(작업 단위 하나 이상을 Construction 단계들로 한 번 끝까지 만들어, 돌아가는 결과로 끝내는 한 번의 빌드 묶음)의 순서를 정합니다. 의존 관계 때문에 U1(걷는 뼈대) → U2 → U3 순서는 이미 정해져 있습니다. 고를 수 있는 것은 U3 뒤의 U4·U5·U6 순서, U7·U8 순서, 그리고 일정이 밀릴 때 무엇을 뺄지입니다.
>
> 이미 정해진 것: 첫 Bolt는 **걷는 뼈대**(처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전)인 U1이고, 끝나면 요청자가 실제로 띄워 보고 승인합니다(team.md).

## Q1. [전달] 무엇부터 만들지

A. 뼈대(U1) → 수집(U2) → 계층과 사람(U3) 다음에는 **시연 이야기 순서**(추적 → 성과 → 거버넌스)로: U4 의사결정과 시간 → U5 비용 → U6 거버넌스 → U7 시연 → U8 보고와 분석. U4는 가장 크고 어려우며(그래프) 시연 가치도 가장 커서 위험과 가치 모두 먼저 다룰 이유가 있음 (제안)
B. 위험 먼저: U4 다음에 U6(다른 하니스 파일 위치가 불확실) → U5 → U7 → U8
C. 쉬운 것 먼저: U5 → U6 → U4 → U7 → U8 (빨리 많은 화면을 채움)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [전달] 점수 모델로 순위를 매길지

WSJF(Weighted Shortest Job First: 가치·급함·위험 감소를 크기로 나눈 점수가 높은 것부터)를 쓸 수 있습니다.

A. 쓰지 않음 — 고를 수 있는 순서가 U4·U5·U6, U7·U8 두 군데뿐이라 이유를 글로 적는 것으로 충분 (제안)
B. WSJF 점수표를 만들어 순서를 정함
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [전달] Bolt 하나의 크기

A. 작업 단위 하나 = Bolt 하나 (8개 Bolt). 팀 작업 방식대로 Bolt마다 `main`에 스쿼시 병합되어 커밋 하나로 남음 (제안)
B. 관련 단위를 묶음 (예: U5+U6, U7+U8 → 6개 Bolt)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [전달] 여러 Bolt를 동시에 만들지

A. 한 번에 하나씩 차례로 — 1인 개발이라 검토가 한 줄로 이어지고, 병합 충돌 위험이 없음. 경계는 동시 개발이 가능하게 지켜 두었으므로 나중에 바꿀 수 있음 (제안)
B. U4·U5·U6, U7·U8을 동시에 만듦 — 빨라지지만 체크포인트 검토가 한꺼번에 몰림
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [전달] 바깥에서 기다려야 할 것

A. 막는 것은 없음. GitHub 저장소(`DrakeRHEE/aidlc-atlas`)와 GitHub Actions는 이미 있고, 데모 데이터는 직접 만듦. Git 호스팅 출처(US1.2)를 시험할 GitHub 시험 저장소(데모 기록만 담음)와 읽기 전용 토큰 하나는 U2 전에 요청자가 준비 (제안)
B. 그 밖에 기다려야 할 것이 있음 (사내 승인, 실제 데이터 접근 등 — 적어 주세요)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [위험] 가장 걱정되는 것 (여러 개 가능)

A. 일정 — 2026-11-29 무렵 시연까지 8개 Bolt (제안: 아래 Q7의 뺄 순서로 대비)
B. 의사결정 그래프(U4)의 복잡도
C. 실제 사내 기록의 형식이 데모와 다를 가능성 (다른 하니스, 오래된 2.x 버전)
D. 시연 당일의 안정성 (실제 데이터 모드에서 느리거나 깨짐)
X. Other (please specify)

[Answer]: B, D, X — 나중에 추가적인 요구사항을 더 요청할꺼야. 아마 다음 인텐트에서? 요구사항에 대해 트리 형태로 구현 되었는지 여부와 구현된 이러한 요구사항이 어디에 어떻게 구현되었고 무엇과 연관되어있는지를 대시보드에 보여주고 싶어. 이런거를 나중에 할 수 있을지가.. 걱정점이다. 리뷰 에이전트가 준 피드백과 이게 적용되었는지 여부에 대한 추적성?? 이런 것도 가능하다면 하고싶고.

## Q7. [전달] 일정이 밀릴 때 뺄 순서

A. Must는 빼지 않는다. 밀리면 ① U8의 Could(US5.5~US5.9) → ② U8의 Should(US5.2, US5.3) → ③ U7의 역할별 첫 화면(US5.4, Should) 순서로 뺀다. 판단 시점은 U6 완료 때(남은 날짜로 판단) (제안)
B. 시연 가이드(U7)를 먼저 빼고 보고(U8)를 지킴
C. Not yet defined
X. Other (please specify)

[Answer]: A

## 답변 메모

- **Q2**: 요청자가 점수 모델의 장단점을 물었다. WSJF로 U4·U5·U6을 대략 매기면 U5(3.0)가 U4(2.6)보다 앞서, 크지만 가장 위험한 그래프(U4)가 뒤로 밀린다는 점을 설명했고, 요청자는 A(쓰지 않음)를 골랐다.
- **Q6의 X(다음 인텐트 걱정)**: 요구사항 구현 추적 트리와 리뷰 피드백 반영 추적은 다음 인텐트에서 할 수 있다. 근거 데이터(단계별 `traceability.json`, GATE_APPROVED의 지적 처리, `reviews/review-NN.md`)가 이미 기록에 커밋되고, 이번 읽기 계약(C14)은 더하는 변경이 자유라 RecordReader(U2)만 넓히면 된다. 두 항목을 `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`의 "다음 인텐트에서 요청할 예정인 항목"에 남겼다. 이번 인텐트의 계획은 바꾸지 않는다.

## Consolidated Summary Confirmation

- 순서: U1 걷는 뼈대 → U2 수집 → U3 계층과 사람 → U4 의사결정과 시간 → U5 비용 → U6 거버넌스 → U7 시연 → U8 보고와 분석 (시연 이야기 순서, U4는 위험·가치 모두 커서 먼저) (Q1)
- 점수 모델: 쓰지 않고 순서의 이유를 글로 적음 (Q2)
- Bolt 크기: 작업 단위 하나 = Bolt 하나, 8개. Bolt마다 `main`에 스쿼시 병합 (Q3)
- 동시 진행: 차례로 하나씩 (Q4)
- 바깥 의존: 막는 것 없음. U2 전에 데모 기록만 담은 GitHub 시험 저장소와 읽기 전용 토큰을 요청자가 준비 (Q5)
- 걱정: 의사결정 그래프 복잡도, 시연 당일 안정성. 다음 인텐트의 요구사항 구현 추적 트리·리뷰 피드백 반영 추적은 미룬 항목에 남김 (Q6)
- 뺄 순서: Must는 유지. U8 Could(US5.5~US5.9) → U8 Should(US5.2, US5.3) → 역할별 첫 화면(US5.4). U6 완료 때 남은 날짜로 판단 (Q7)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
