# 계약 설계 질문 — 시각화 개선 인텐트

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U9~U14, 연결 지점 표), `inception/domain-design/components.md`(엔티티 모양), `inception/requirements-analysis/requirements.md`(NFR1 성능, NFR2 한도, NFR7 호환), `aidlc/spaces/default/codekb/aidlc-atlas/api-documentation.md`(C1 공통 규칙: `/api/v1` 한 버전, `{ data, meta }` 봉투, 오류 모양, 필드 더하기는 자유·삭제와 이름 바꾸기는 제공·사용 단위를 함께 바꿈).
>
> 이미 정해진 것(묻지 않음): 모든 계약은 같은 프로세스 안이다. 화면 ↔ 서버는 동기 HTTP(`/api/v1`, 지금 C1 규칙 그대로), 서버 단위 사이는 모듈 가져오기(`index.ts` 문), 화면 단위 사이는 숫자 자리(C13)와 모듈 가져오기. 바깥에 여는 API는 없다(`127.0.0.1`만, 인증 없음). 비동기 이벤트는 없다.

## Question 1
새 숫자(추적, 히어로, 날짜별 비용, 증감, 히트맵)는 API에 어떻게 더할까요?

A. 모두 **새 경로**로 더한다(예: `/intents/:intentKey/trace`, `/trace/intents`, `/metrics/hero`, `/cost/daily`, `/reports/trend`, `/reports/activity`). 기존 경로의 응답은 한 글자도 바꾸지 않아 기존 시험·화면이 그대로다 (추천)
B. 가까운 기존 응답에 **선택 필드**로 붙인다(예: `/reports/summary`에 `previous`, `/cost/summary`에 `daily`)
X. Other (please specify)

[Answer]: A

## Question 2
추적 트리는 서버가 어떻게 줄까요? (NFR1: 첫 표시 1초, 한 줄 펼치기 100ms, 자식 200개 넘으면 100개 + [더 보기])

A. 첫 응답에 게이지·상태별 수·**상위 줄과 그 바로 아래 한 층**만 주고, 줄을 펼칠 때마다 그 줄의 자식(100개씩)을 따로 부른다. 응답이 작아 큰 인텐트에서도 빠르다 (추천)
B. 첫 응답에 **트리 전체**를 주고 화면이 펼치기·[더 보기]를 혼자 한다. 펼칠 때 요청이 없지만 큰 인텐트는 첫 응답이 수 MB가 될 수 있다
X. Other (please specify)

[Answer]: A
