# 스토리 → 작업 단위 — 시각화 개선 인텐트

> 입력: `inception/user-stories/stories.md`(US1.1~US8.4, 27개), `unit-of-work.md`(U9~U14), `inception/domain-design/traceability.json`(스토리 → 구성 요소). 한 줄에 이름을 적은 단위는 그 스토리의 인수 기준을 모두 자기 기능 설계에서 추적한다.

## 스토리별 단위

| Story | Unit ID | Directory | 우선순위 | 메모 |
|---|---|---|---|---|
| US1.1 | U9 | u9-traceability | Must | 게이지(코드·시험 연결, NFR 판정) |
| US1.2 | U9 | u9-traceability | Must | 추적 트리 |
| US1.3 | U9 | u9-traceability | Must | 끊김·미룸·해당 없음·알 수 없음 |
| US1.4 | U9 | u9-traceability | Must | 메뉴 "추적" 목록 |
| US1.5 | U9 | u9-traceability | Must | 샘플 추적 기록, 미룬 항목 표시 |
| US2.1 | U12 | u12-dashboard-hero | Must | 히어로 숫자 넷과 추이 |
| US2.2 | U12 | u12-dashboard-hero | Must | 온보딩 안내 |
| US2.3 | U12 | u12-dashboard-hero | Must | 기존 대시보드 유지 |
| US3.1 | U11 | u11-intent-detail | Must | 수평 간트 |
| US3.2 | U10; U11 | u10-visual-kit; u11-intent-detail | Must | 색 정의·대비 시험은 U10, 간트·그래프에서 같은 색 쓰기(AC3.2.1)는 U11 |
| US4.1 | U11 | u11-intent-detail | Must | 확대·이동·미니맵 |
| US4.2 | U11 | u11-intent-detail | Must | 단계 경계선·묶음 |
| US5.1 | U11; U9 | u11-intent-detail; u9-traceability | Must | 탭 틀은 U11, 요약 탭의 추적 요약 줄(AC5.1.2)은 U9 |
| US5.2 | U11 | u11-intent-detail | Must | 피드 기본 "사람 결정만" |
| US5.3 | U11 | u11-intent-detail | Must | 시연 장면 3·4·6, 장면 1~8 끝-끝 |
| US6.1 | U13 | u13-cost-report-charts | Should | 비중 도넛 |
| US6.2 | U13 | u13-cost-report-charts | Should | 날짜별 비용 선 |
| US6.3 | U13 | u13-cost-report-charts | Should | 보고 증감·주간 추이 |
| US6.4 | U13 | u13-cost-report-charts | Should | 활동 히트맵 |
| US7.1 | U14 | u14-polish-fixes | Could | KPI 카드·스켈레톤 |
| US7.2 | U14 | u14-polish-fixes | Could | 모델·에이전트 색 넓히기. 색 정의 자체는 U10에 있고(U13 도넛이 씀), U14는 지난 비용·거버넌스 화면에 적용한다(FR7.2를 이렇게 나눔) |
| US7.4 | U14 | u14-polish-fixes | Could | 이니셜 아바타 |
| US7.3 | U14 | u14-polish-fixes | Could | 상단 표시줄·제목·파비콘 |
| US8.1 | U14 | u14-polish-fixes | Could | 목록 이름 이동·필터 접힘 |
| US8.2 | U14 | u14-polish-fixes | Could | 완료 진행률·날짜 형식 |
| US8.3 | U14 | u14-polish-fixes | Could | 종류 배지 |
| US8.4 | U14 | u14-polish-fixes | Could | 첫 화면 콘솔 오류 |

## 여러 단위에 걸친 스토리

| Story | 나눔 |
|---|---|
| US3.2 | U10: 공통 색 정의와 라이트·다크 대비 시험(AC3.2.2). U11: 간트·그래프가 그 색을 같은 뜻으로 쓰기(AC3.2.1의 간트·그래프 부분). 추적 트리의 같은 색 쓰기는 U9가 U10 부품을 쓰며 따라온다(U9 기능 설계의 시험에 넣음) |
| US5.1 | U11: 탭 다섯, `?tab=`, 요약 탭 머리·핵심 숫자(AC5.1.1·AC5.1.3, AC5.1.2의 머리·숫자). U9: AC5.1.2의 추적 요약 줄과 "추적 정보 없음" |

`traceability.json`은 줄마다 단위 하나만 받으므로 두 줄은 주된 단위를 적었다(US3.2 → U10, US5.1 → U11). 나머지 단위(U11, U9)의 몫은 위 표와 그 단위의 기능 설계 추적에 남는다.

## 단위 안 구현 순서

| 단위 | 단위 안 순서 |
|---|---|
| U9 | ① RecordReader 해석과 한도 → ② TraceIndex 사슬·상태 → ③ 게이지·목록 요약 → ④ 추적 API → ⑤ 샘플 추적 기록 → ⑥ 추적 탭·요약 줄 화면 → ⑦ 메뉴 "추적" 목록 → ⑧ 끝-끝·axe·성능 시험 |
| U10 | ① 공통 색 정의·대비 시험 → ② TimeRules 추가 → ③ 시각 부품 → ④ 날짜 형식 → ⑤ 숫자 자리 id·ESLint 규칙 |
| U11 | ① 탭 틀·주소 → ② 요약 탭 → ③ 간트 → ④ 그래프 묶음 계산(순수 함수) → ⑤ 미니맵·확대·키보드 → ⑥ 단계 경계선 → ⑦ 피드 기본값 → ⑧ 시연 장면 경로·끝-끝 |
| U12 | ① U4·U5 문 열기 → ② ValueMetrics 지표·주별 점 → ③ 히어로 API → ④ 히어로 카드 자리 → ⑤ 온보딩 안내 → ⑥ 대시보드 배치 → ⑦ 성능·끝-끝 |
| U13 | ① 날짜별 비용 응답 → ② 도넛·선 화면 조각 → ③ 증감·주간 추이 → ④ 히트맵 집계·화면 → ⑤ 묶음 크기·axe |
| U14 | ① 상단 표시줄 설정 메뉴 → ② 제목·파비콘·콘솔 오류 → ③ 사이드바 → ④ 목록 동작 → ⑤ 완료 진행률·날짜 형식 → ⑥ 종류 배지 → ⑦ KPI 카드·아바타·스켈레톤 → ⑧ 색 넓히기 |

## 빠짐 확인

- 스토리 27개 모두 단위가 있다(위 표). Must 15개는 U9~U12, Should 4개는 U13, Could 8개는 U14.
- 단위 6개 모두 줄이 있다: U9(6줄), U10(1줄), U11(7줄), U12(3줄), U13(4줄), U14(8줄).
