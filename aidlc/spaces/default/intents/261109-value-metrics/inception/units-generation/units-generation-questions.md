# 작업 단위 분해 질문 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/domain-design/components.md`(새 구성 요소 3 + 기존 변경 10)·`decisions.md`(ADR 6), `inception/requirements-analysis/requirements.md`(Must 1~6·12, Should 7~9, Could 10~11), `inception/user-stories/stories.md`, `inception/practices-discovery/team-practices.md`(단위마다 main 커밋+verify).
>
> 이미 정해진 것은 묻지 않는다: 경계 전략은 **기능 조각**(구성 요소 경계를 따름 — 도메인 설계 확정), 배포 모델은 **단일 앱 임베디드**(모듈형 모놀리스 — 기존 구조), 병렬 가능성은 DAG가 말하고 경제적 순서는 Delivery Planning 몫. 아래 2개만 분해 형태가 갈린다.

## Questions

## Q1. [아키텍트] 단위 굵기 — 8단위 분해안 (U22~U29)

제안 분해: **U22** 공용 부품(칩·빈 상태·형식 함수), **U23** 가치 서버(집계+기준선 저장), **U24** 가치 화면(카드 3종+설정 칸+대시보드 2단), **U25** 보고·히어로 칩(겹침 버그 수정 포함), **U26** 추적 도입 전(판정+표시), **U27** 피드·그래프 가독성, **U28** 색·빈 상태 적용, **U29** 시험 수 파싱(Could). 단위마다 `npm run verify`+main 커밋이 한 번씩이라, 단위가 가늘수록 커밋·검증점이 많고 굵을수록 한 커밋이 커집니다.

A. 8단위 그대로 — 직전 인텐트(7단위)와 비슷한 굵기, 커밋 이력이 기능 조각과 1:1
B. 6단위로 합침 — U22를 U24에, U29를 U23에 흡수 (커밋 수 줄지만 U24·U23이 XL로 커짐)
C. 더 가늘게 — U24를 카드/대시보드 재배치로 분할 등 10+단위
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Q2. [아키텍트] Could 요구(FR10 일부·FR11)의 단위 처리

FR11(시험 수·커버리지 파싱)은 Could이고 "일정 부족 시 Could부터 뺀다"가 요청자 방침입니다. (FR10 빈 상태·숫자 표기는 U22·U28에 이미 들어 있음 — 뺄 때 함께 빠질 수 있게 U28로 모아 둠.)

A. U29로 DAG에 두되 "생략 가능" 표시 — Delivery Planning이 마지막에 놓고, 일정 부족 시 그 단계에서 빼고 deferred-backlog에 남김
B. 지금 범위에서 제외 — U29 없이 7단위, FR11은 바로 deferred-backlog("구조화 파일이 생기면")
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Assumptions & Open Questions

- [assumption] 새 서버·화면 소스 폴더는 u10(도메인 설계 가정 그대로), 작업 단위 번호는 직전 인텐트 U21 다음인 U22부터 잇는다.
- [assumption] 단위 간 계약(자리 계약, API 모양)은 Contract Design이 적는다 — 이 단계는 위상(DAG)만 정한다.
