# 스토리와 작업 단위 대응 — 화면 재구성·플러그인 인텐트

> 입력: `inception/user-stories/stories.md`(US1.1~US14.1, 27개), 이 단계의 `unit-of-work.md`(U15~U21).
>
> 한 줄에 단위가 여럿이면 `;`로 나눈다. 줄에 이름이 오른 단위는 그 줄 스토리의 인수 기준을 모두 자기 Functional Design에서 추적한다.

## 대응표

| Story | Unit ID | Directory | 메모 |
|---|---|---|---|
| US1.1 | U19 | u19-explorer-master-detail | 트리 페인 + 상세 패널 |
| US1.2 | U19 | u19-explorer-master-detail | 주소 선택 상태 |
| US1.3 | U19 | u19-explorer-master-detail | 키보드 트리·패널 포커스 |
| US1.4 | U19 | u19-explorer-master-detail | 분할 패널 공유, 시연 8장면 |
| US2.1 | U18 | u18-metric-cards-dashboard | 핵심 지표 중심, 중복 없음 |
| US2.2 | U18 | u18-metric-cards-dashboard | 수 요약 한 줄 |
| US2.3 | U18 | u18-metric-cards-dashboard | 접힌 자세한 숫자와 링크 |
| US3.1 | U18 | u18-metric-cards-dashboard | 카드 한 규격 |
| US4.1 | U15; U16 | u15-plugin-records; u16-plugin-adoption | U15: 출처 종류·검사·폴더 읽기, U16: 설정 화면 양식 |
| US4.2 | U15; U16 | u15-plugin-records; u16-plugin-adoption | U15: 매니페스트 해석, U16: 카탈로그 카드 |
| US4.3 | U15; U16 | u15-plugin-records; u16-plugin-adoption | U15: 깨진 매니페스트 읽기 문제, U16: 사내 도구 탭 구분 |
| US5.1 | U16 | u16-plugin-adoption | 적용 상태 판정과 표시 |
| US5.2 | U16 | u16-plugin-adoption | 버전 다름·저작 버전 모름 |
| US5.3 | U16 | u16-plugin-adoption | 유형별 표시 |
| US5.4 | U16 | u16-plugin-adoption | 읽기만(설치·합성·켜기 없음) |
| US6.1 | U17 | u17-gantt-plugin-stages | 플러그인 단계 배지 |
| US6.2 | U17 | u17-gantt-plugin-stages | 네 경우 |
| US7.1 | U20 | u20-trace-chain | 사슬 트리 |
| US7.2 | U20 | u20-trace-chain | FR 게이지 |
| US7.3 | U20 | u20-trace-chain | 아직 추적 전 |
| US8.1 | U17 | u17-gantt-plugin-stages | 페이즈 묶음 |
| US9.1 | U16 | u16-plugin-adoption | 프로젝트 플러그인 칸 |
| US10.1 | U21 | u21-polish-spread | 조직별 채택률 |
| US11.1 | U21 | u21-polish-spread | 900px 정리 |
| US12.1 | U21 | u21-polish-spread | 콘솔 오류 0건 |
| US13.1 | U15; U16; U17 | u15-plugin-records; u16-plugin-adoption; u17-gantt-plugin-stages | U15: 샘플 기록, U16: 적용 상태 시연, U17: 플러그인 단계 간트 시연 |
| US14.1 | U19 | u19-explorer-master-detail | 역할 상자 제거 |

## 여러 단위에 걸친 스토리

| Story | 단위 | 나눈 방식 |
|---|---|---|
| US4.1~US4.3 | U15, U16 | 읽기와 출처 검사(서버 아래층)는 U15, 판정·화면은 U16 |
| US13.1 | U15, U16, U17 | 샘플 기록은 U15, 그 기록이 화면에 보이는지는 각 화면 단위가 확인 |

공통으로 지키는 것(모든 단위): axe 등급과 상관없이 위반 0건(라이트·다크), ko·en 문구, 숫자 뜻·API 모양 유지(NFR3·NFR7·NFR8), 실제 데이터 금지(NFR4), 읽기 전용(NFR5).

## 단위 안 구현 순서

| 단위 | 순서 |
|---|---|
| U15 | 공유 계약 필드 → 출처 종류·검사 → 플러그인 폴더 해석 → 하니스 파일 해석 → 스냅샷 싣기 → 샘플 데이터와 저장소 검사 시험 |
| U16 | 카탈로그 계산 → 적용 판정 순수 함수 → `/plugin-status`·카탈로그 응답 → 프로젝트 요약 문 → 플러그인 화면 탭 넷 → 설정 화면 양식 → 프로젝트 칸 → 끝-끝·axe |
| U17 | 귀속 순수 함수 → 단계 실행·간트 응답 필드 → 간트 행 묶기(gantt-rows) → 페이즈 머리·배지 화면 → 끝-끝·axe |
| U18 | MetricCard 규격 → 대시보드 배치와 접힌 영역 → 카드 직접 그리던 곳 바꾸기 → 첫 화면 합격 끝-끝·axe |
| U19 | 앱 틀 분할 패널 계약 → 탐색 트리 페인·상세 패널 → 시연 가이드 등록·열기 요청 → 역할 상자 제거 → 장면 1~8 끝-끝·axe |
| U20 | 추적 상태 순수 함수 → 응답 상태 값 → /trace 사슬 트리·FR 게이지 → 끝-끝·axe |
| U21 | 확산 계산 → 확산 응답·탭 → 900px 위 표시줄·표·사이드바 → 콘솔 오류 원인 확인·수정 → 끝-끝·axe |

## 대응 확인

- 스토리 27개가 모두 하나 이상의 단위에 대응한다.
- 단위 7개가 모두 하나 이상의 스토리를 갖는다(U15: 4, U16: 9, U17: 4, U18: 4, U19: 5, U20: 3, U21: 3).

## Assumptions & Open Questions

- traceability.json은 줄마다 대상 하나만 받는다. 여러 단위에 걸친 줄(US4.1~US4.3, US13.1)은 이 표의 첫 단위(U15)를 적었고, 나머지 단위는 이 표가 원본이다.
- [assumption] US13.1의 인수 기준 중 "샘플 모드에서 모든 상태가 보인다"는 U16·U17의 끝-끝 시험이 확인하고, "실제 데이터 없음"은 U15의 저장소 검사 시험이 확인한다.
