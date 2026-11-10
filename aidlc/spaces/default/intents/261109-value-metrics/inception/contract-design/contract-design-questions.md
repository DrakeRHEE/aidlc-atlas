# 계약 설계 질문 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(통합 지점 표), `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`(NFR7 호환·NFR2 보안).
>
> 이미 정해진 것은 묻지 않는다: 외부(시스템 밖) 소비자는 없고(127.0.0.1 로컬, 같은 출처 브라우저만), 메커니즘은 전부 기존 패턴 — 동기 REST GET + `{ data, meta }` 봉투, 쓰기는 `apiSend`, 오류는 C1 모양, 호환 정책은 NFR7(필드 추가·열거 값 추가·새 경로만, `*_REQUIRED_FIELDS` 불변), 시간 한도는 api-client 10초. 아래 2개만 계약 모양이 갈린다.

## Questions

## Q1. [아키텍트] 파생 지표 API의 묶음 형태 (U23 → U24·U25 경계)

대시보드는 리드 문장·지렛대·보증·절감 네 가지를 함께 그리고, 보고 히어로(U25)는 지렛대·델타만 쓴다. 응답을 어떻게 묶을까요?

A. **종합 1 + 기준선 1** — `GET /value/insights` 하나가 네 묶음(지렛대·규모, 절감, 리드 조각, 보증)을 함께 주고(범위 질의: 조직 전체 또는 인텐트), 기준선은 `GET·PUT /value/baseline` 별도. 화면 요청이 적고(대시보드 1회) 캐시 슬롯도 하나 — U8 핵심 지표(`/value-metrics` 류)의 "한 번에 주기" 선례와 같음. U25는 같은 응답에서 지렛대·델타만 골라 씀.
B. 지표별 분리 — `/value/leverage`, `/value/savings`, `/value/lead`, `/value/assurance` 4경로. 화면이 필요한 것만 받지만 대시보드가 4회 요청, 과장 방지·성립 플래그 계약이 4벌.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Q2. [아키텍트] 델타 "좋은 방향" 메타데이터의 위치 (UI 자료 열린 질문 1 — 계약 수준에서 확정)

델타 칩 색이 따르는 "좋은 방향"(비용 증가=나쁨, 완료 증가=좋음)을 어디에 둘까요? 응답 모양이 갈리는 계약 결정이라 FD가 아니라 여기서 못 박는 것이 맞습니다.

A. **서버 응답에 포함** — 델타를 주는 응답이 지표마다 `goodDirection: "up"|"down"`을 함께 줌. 지표의 의미(좋음/나쁨)는 지표 정의의 일부라는 원칙 — 새 지표가 생겨도 화면 수정 없이 칩 색이 맞음. 응답 몇 바이트 늘어남.
B. 화면 상수 — 화면이 지표 키 → 방향 표를 가짐. 응답은 그대로지만 서버와 화면에 지표 목록이 이중으로 생기고, 빠뜨리면 중립색으로 떨어짐.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me — UI 열린 질문 1이 이 답으로 확정됨)

## Assumptions & Open Questions

- [assumption] 자리 계약(대시보드 3자리·요약 탭 지렛대 줄 — 검토 R-08)은 기존 등록 체계(C13/C26)의 확장이라 형태가 하나뿐이어서 묻지 않고 계약 요약에 명시한다: 자리 이름·종류·등록 주체·조립 위치.
- [assumption] 지렛대·절감의 정확한 수식은 여전히 FD 몫 — 계약은 필드 이름·단위·성립 플래그만 고정하고 값의 계산식은 고정하지 않는다.
