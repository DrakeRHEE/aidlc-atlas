# 비기능 요구사항 질문 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력:
> - 이 단위의 `functional-design/`(BR119~BR122, 공유 저장·지연 패널 전제)
> - `inception/requirements-analysis/requirements.md`(NFR1: 상세 패널 1초 / NFR3 axe 0건 / NFR7 시연 8장면·응답 모양 / NFR9 커버리지 / NFR10 진입 묶음 한도·새 의존 없음)
> - `inception/contract-design/contract-summary.md`(C36)
> - `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`
> - 실측: 진입 묶음 708,633B / 한도 709,610B(여유 977B — U18 뒤)
>
> 묻지 않고 정해 두는 것(앞 단계·team.md가 이미 정함):
> - 패널 1초 목표는 인셉션 NFR1의 값 그대로다(새 수치 없음).
> - axe는 등급 무관 0건, 라이트·다크 둘 다(team.md). 탐색 화면은 선택 없음·선택됨(패널 열림)·전환 버튼 보임 상태를 검사한다.
> - 진입 묶음 한도는 올리지 않는다(709,610B). 역할 상자 제거가 줄이는 몫이 있고, 패널 내용은 지연 묶음으로 뺀다(FD 전제).
> - 새 실행 의존 0개. 서버·API 변경 없음(화면 전용).

## Questions

없음. 이 단위의 비기능 목표는 모두 인셉션 NFR·team.md·지난 값으로 정해져 있어 요청자가 새로 정할 수치가 없다.

## Assumptions & Open Questions

- [assumption] 패널 1초는 측정 시험으로 새로 재지 않는다(이미 받은 데이터의 클라이언트 렌더 + 진행 중 수 질의 1개 — 기존 화면 이동 1초 시험 방식과 같은 끝-끝 대기 한도로 확인). 흔들리는 시간 시험을 더하지 않는다(team.md).
