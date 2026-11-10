# 스토리–단위 대응표 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/user-stories/stories.md`(US1.1~US12.1, 하위 스토리 28개), `unit-of-work.md`(U22~U29). 한 행이 여러 단위에 걸치면 `;`로 구분 — 행에 적힌 단위는 그 항목의 수용 기준 일부를 자기 Functional Design에서 추적한다.

## 대응표

| 상류 ID | Unit ID | Directory |
|---|---|---|
| US1.1 | U23;U25 | u23-value-server;u25-report-chips |
| US1.2 | U23;U24 | u23-value-server;u24-value-dashboard |
| US1.3 | U24;U25 | u24-value-dashboard;u25-report-chips |
| US2.1 | U23;U24 | u23-value-server;u24-value-dashboard |
| US2.2 | U23;U24 | u23-value-server;u24-value-dashboard |
| US2.3 | U23 | u23-value-server |
| US3.1 | U23;U24 | u23-value-server;u24-value-dashboard |
| US3.2 | U23 | u23-value-server |
| US3.3 | U23;U24 | u23-value-server;u24-value-dashboard |
| US4.1 | U23;U24 | u23-value-server;u24-value-dashboard |
| US4.2 | U24 | u24-value-dashboard |
| US5.1 | U22 | u22-value-kit |
| US5.2 | U22;U23 | u22-value-kit;u23-value-server |
| US5.3 | U25 | u25-report-chips |
| US6.1 | U26 | u26-trace-before |
| US6.2 | U26 | u26-trace-before |
| US6.3 | U26 | u26-trace-before |
| US7.1 | U24 | u24-value-dashboard |
| US7.2 | U24 | u24-value-dashboard |
| US8.1 | U27 | u27-feed-graph |
| US8.2 | U27 | u27-feed-graph |
| US9.1 | U28 | u28-visual-polish |
| US9.2 | U28 | u28-visual-polish |
| US10.1 | U22;U28 | u22-value-kit;u28-visual-polish |
| US10.2 | U22;U24;U25 | u22-value-kit;u24-value-dashboard;u25-report-chips |
| US10.3 | U22;U24 | u22-value-kit;u24-value-dashboard |
| US11.1 | U29 | u29-test-metrics |
| US12.1 | U23;U24 | u23-value-server;u24-value-dashboard |

## 여러 단위에 걸친 항목 (교차 관심사)

- **US1(지렛대)·US2(기준선·절감)·US3(리드 문장)·US4(보증)·US12(샘플 동등성)**: 계산·검증·과장 방지는 U23(서버), 표시·상호작용은 U24(가치 화면) 또는 U25(히어로) — 서버/화면 분담이 일관된 패턴.
- **US5.2(좋은 방향 색)**: 칩 표시 규격은 U22, 메타데이터가 서버 지표 정의에 놓이면 U23 — FD 확정(UI 열린 질문 1)에 따라 한쪽이 공집합이 될 수 있다.
- **US10(숫자 표기·빈 상태)**: 부품·형식 함수는 U22, 적용은 쓰는 화면의 단위(U24·U25·U28).

## 단위 안 구현 순서 (단위 내부의 자연 순서 — 단위 간 순서 아님)

- U23: 기준선 구역·검증 → 집계 순수 계산(지렛대→규모→리드 조각→보증) → 캐시 슬롯·라우트 → 샘플 기본값.
- U24: 요청 훅·부품(칩 소비) → 설정 칸 → 대시보드 자리·2단 재배치 → 요약 탭 지렛대 줄.
- U25: 보고 6카드 칩 교체(겹침 버그) → 히어로 칩 → 히어로 지렛대 문구(높이 상한 확인).
- U26: 판정 순수 함수(FD 규칙) → 네 경로 전파 확인 → 목록 줄 표시.
- U27: 접기 순수 계산 → FeedGroupRow → 그래프 라벨 배치 계산 → 포커스 그룹 툴팁.
- U28: 색 변수 승격(화면별 치환) → 도넛 팔레트 → 빈 상태 3곳.

## 포함 확인

- 상류 US 28개 전부 배정됨(빈 행 없음). U22~U29 여덟 단위 전부 한 행 이상을 가진다 — U22(US5.1·5.2·10.1~10.3, 5행), U23(11행), U24(**13행** — 검토 R-06 수정: US1.2·1.3·2.1·2.2·3.1·3.3·4.1·4.2·7.1·7.2·10.2·10.3·12.1), U25(US1.1·1.3·5.3·10.2, 4행), U26(US6.1~6.3, 3행), U27(US8.1~8.2, 2행), U28(US9.1·9.2·10.1, 3행), U29(US11.1, 1행).

## Assumptions & Open Questions

- [assumption] traceability.json의 행당 target은 그 항목의 **주 구현 단위** 하나다(서버·화면이 갈리면 계산을 소유한 쪽) — 표의 전체 분담은 이 문서가 기록한다.
