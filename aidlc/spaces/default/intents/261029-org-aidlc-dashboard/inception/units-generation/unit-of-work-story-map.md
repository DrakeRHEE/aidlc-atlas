# 스토리 → 작업 단위 대응 — AIDLC Atlas

> 입력: `inception/user-stories/stories.md`(US1.1~US5.9), `unit-of-work.md`, `unit-of-work-dependency.md`.
>
> 한 줄에 단위가 여럿이면, 이름이 오른 단위는 모두 자기 Functional Design에서 그 스토리의 인수 기준 전부를 추적하고, 그중 자기 몫을 구현한다. 몫은 "나눠 맡는 부분" 칸에 적는다.

## 대응표

| Story | Unit ID | Directory | 우선순위 | 나눠 맡는 부분 |
|---|---|---|---|---|
| US1.1 | U1; U2 | u1-walking-skeleton; u2-ingestion | Must | U1: 데모 출처 하나의 상태·인텐트 목록 읽기, 읽기 전용. U2: 로컬 폴더 등록, 감사 기록, 깨진 줄, 폴더 없음, 기록 없음 안내 |
| US1.2 | U2 | u2-ingestion | Must | — |
| US1.3 | U2 | u2-ingestion | Must | — |
| US1.4 | U1; U7 | u1-walking-skeleton; u7-demo | Must | U1: 최소 데모 기록(실제 형식, 실제 데이터 없음). U7: 시연 규모 구성 완성(AC1.4.1), 실제 데이터처럼 등록해도 같은 화면 |
| US1.5 | U2 | u2-ingestion | Must | — |
| US1.6 | U2 | u2-ingestion | Must | 같은 프로젝트 합치기와 주 출처 선택(R-03). AC1.6.3의 조직 지정 유지는 U3의 지정 저장을 프로젝트 키로 확인 |
| US1.7 | U2 | u2-ingestion | Must | — |
| US1.8 | U1; U2 | u1-walking-skeleton; u2-ingestion | Must | U1: 명령 한 번으로 띄우기, `127.0.0.1` 바인딩. U2: 설정이 없을 때 안내와 [설정으로] [데모 켜기] |
| US2.1 | U3; U4; U5 | u3-hierarchy-people; u4-decisions-time; u5-cost | Must | U3: 대시보드와 계층 수·진행 중 수·조직 목록·카드 이동. U4: 경과 시간 합계·의사결정 수·최근 의사결정. U5: 비용 합계 |
| US2.2 | U1; U3 | u1-walking-skeleton; u3-hierarchy-people | Must | U1: 탐색 트리와 경로 표시. U3: 대시보드에서 들어가기, 키보드 조작, 미분류 포함 합계 |
| US2.3 | U3 | u3-hierarchy-people | Must | — |
| US2.4 | U3; U4; U5; U6 | u3-hierarchy-people; u4-decisions-time; u5-cost; u6-governance | Must | U3: 조직·매핑 출처·저장소·하니스·팀·인텐트 수. U4: 경과 시간. U5: 비용. U6: 플러그인 켜짐 수 |
| US2.5 | U3; U4; U5 | u3-hierarchy-people; u4-decisions-time; u5-cost | Must | U3: 팀 상세와 인텐트 목록. U4: 경과 시간·참여자 수. U5: 비용 |
| US2.6 | U3 | u3-hierarchy-people | Must | — |
| US2.7 | U3; U4 | u3-hierarchy-people; u4-decisions-time | Must | U3: 상단 검색. U4: "의사결정에서 찾기" 연결 |
| US2.8 | U3 | u3-hierarchy-people | Must | — |
| US2.9 | U3 | u3-hierarchy-people | Must | — |
| US2.10 | U4 | u4-decisions-time | Must | — |
| US2.11 | U4 | u4-decisions-time | Must | — |
| US2.12 | U4 | u4-decisions-time | Must | — |
| US2.13 | U4 | u4-decisions-time | Must | — |
| US3.1 | U4 | u4-decisions-time | Must | — |
| US3.2 | U4 | u4-decisions-time | Must | — |
| US3.3 | U5 | u5-cost | Must | — |
| US3.4 | U5 | u5-cost | Must | — |
| US4.1 | U6 | u6-governance | Must | — |
| US4.2 | U6 | u6-governance | Must | — |
| US4.3 | U6 | u6-governance | Must | — |
| US5.1 | U7 | u7-demo | Must | — |
| US5.2 | U8 | u8-reports-analytics | Should | — |
| US5.3 | U8 | u8-reports-analytics | Should | — |
| US5.4 | U7 | u7-demo | Should | — |
| US5.5 | U8 | u8-reports-analytics | Could | — |
| US5.6 | U8 | u8-reports-analytics | Could | — |
| US5.7 | U8 | u8-reports-analytics | Could | — |
| US5.8 | U8 | u8-reports-analytics | Could | 맨 먼저 뺄 후보. 빼면 다음 인텐트로(deferred-backlog.md "학습된 규칙 확산과 재사용 현황") |
| US5.9 | U8 | u8-reports-analytics | Could | 맨 먼저 뺄 후보. 지라·컨플루언스·피그마 플러그인이 아직 없어 남긴 링크 형식이 없다. Functional Design에서 형식을 못 정하면 다음 인텐트로(deferred-backlog.md "사내 도구 실제 데이터 읽기") |

## 따로 적어 둘 것

- **US5.8, US5.9 (Could)**: 계획에서는 단위에 넣지 않으려 했으나, 모든 스토리가 한 단위에 속해야 하므로 빼기 쉬운 U8에 넣었다. 실제로 만들지, 다음 인텐트로 넘길지는 Delivery Planning(일정)과 U8의 Functional Design(US5.9의 링크 형식)에서 정한다. 두 항목은 이미 `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`에 있다.
- **C19 AI-DLC 버전 표시**: 스토리 ID가 없다. U6이 맡고 출처는 `inception/refined-mockups/mockups.md`다(R-04).

## 여러 단위에 걸친 스토리

| Story | 걸친 단위 | 이유 |
|---|---|---|
| US1.1, US1.8, US2.2 | U1 + 다음 단위 | 걷는 뼈대가 얇은 조각을 먼저 만들고 다음 단위가 완성한다 |
| US1.4 | U1, U7 | 최소 데모 기록으로 시작해 시연 규모로 완성한다 |
| US2.1, US2.4, US2.5 | U3 + U4·U5·U6 | 화면은 U3이 만들고 숫자(경과 시간, 의사결정, 비용, 플러그인)는 각 기능 단위가 채운다 |
| US2.7 | U3, U4 | 검색은 U3, "의사결정에서 찾기" 연결은 의사결정 찾기를 가진 U4 |

공통 관심사: 화면 문구의 한국어/영어(U2가 틀, 모든 단위가 자기 문구), 접근성(NFR7, 모든 화면 단위), `127.0.0.1` 전용(U1), 실제 데이터 커밋 금지(모든 단위의 테스트 데이터).

## 단위 안 구현 순서

같은 단위 안에서 층을 만드는 순서다. 층마다 구현한 뒤 같은 단위 안에서 그 층의 테스트를 쓰고 돌린다(test-after). 단위 사이의 순서는 Delivery Planning이 정한다.

- **U1**: 최소 데모 기록 → 상태·인텐트 목록 해석 → 출처·프로젝트 키와 자동 매핑 → JSON API → 앱 틀과 탐색·인텐트 목록·상세 머리 → 실행 명령 (US1.4 → US1.1 → US2.2 → US1.8)
- **U2**: AppSettings → SourceRegistry(정규화, 주 출처) → RecordReader(감사 기록, 스냅샷, 바뀐 파일만) → 다시 읽기 일정 → 설정 화면·상단 표시줄·언어 (US1.1 → US1.6 → US1.2 → US1.3 → US1.5 → US1.7 → US1.8)
- **U3**: OrgDirectory(미분류, 지정) → PeopleResolver → 대시보드·탐색 → 프로젝트·팀 상세 → 거르기·검색 → 매핑표 (US2.3 → US2.8 → US2.9 → US2.1 → US2.2 → US2.4 → US2.5 → US2.6 → US2.7)
- **U4**: DecisionTimeline(단계 실행, 이벤트) → 시간 계산 모듈 → 피드 → 타임라인·산출물 → 그래프 → 그래프 상호작용·표 → 의사결정 찾기 → 다른 화면의 숫자 (US2.10 → US3.1 → US3.2 → US2.12 → US2.13 → US2.11 → US2.1·US2.4·US2.5·US2.7)
- **U5**: CostLedger → 다른 화면의 비용 숫자 → 비용 화면 (US3.3 → US2.1·US2.4·US2.5 → US3.4)
- **U6**: 카탈로그 → 적용 상태 판정과 현황 → 버전 표시 → 사내 문서 → 프로젝트 상세의 플러그인 수 (US4.1 → US4.2 → C19 → US4.3 → US2.4)
- **U7**: 데모 데이터 완성 → 시연 장면 → 역할별 첫 화면 (US1.4 → US5.1 → US5.4)
- **U8**: 기간 요약 → 내보내기 → 병목 → 품질 → 조직 비교 → 규칙 확산 → 사내 도구 링크 (US5.2 → US5.3 → US5.5 → US5.6 → US5.7 → US5.8 → US5.9)

## 빠짐 확인

- 스토리 37개 모두 한 단위 이상에 들어갔다. US5.8, US5.9는 U8의 맨 먼저 뺄 후보다(위 "따로 적어 둘 것").
- 모든 단위가 한 줄 이상을 갖는다: U1(4줄), U2(7줄), U3(9줄), U4(10줄), U5(5줄), U6(4줄), U7(3줄), U8(7줄).

## Assumptions & Open Questions

None.
