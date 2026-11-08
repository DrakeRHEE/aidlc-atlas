# 신뢰성 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.171~174), `functional-design/`(BR129.2~129.3·BR130.1·BR130.6).

- **귀속 총함수**: `plugin-attribution.ts`는 전 입력에서 "귀속 없음" 또는 표의 한 값을 돌려준다 — 경계 시험(노드 없음·`pluginStageNodes` 필드 없음·빈 목록·같은 슬러그 중복(첫 노드 승)·빈 문자열 슬러그·`phase` 빈 문자열·`enabled` 생략).
- **묶기 총함수**: `gantt-groups.ts`는 `phase`가 `null`·낯선 값·대소문자 섞인 값·빈 문자열이어도 다섯 묶음 또는 끝의 "기타"에 넣는다. 행이 없는 묶음은 내지 않는다(NFR6.173).
- **그래프 읽기 실패**(NFR6.172): U15가 노드를 비워 주므로 귀속이 사라지고 응답은 성공한다. 읽기 문제는 C30의 U15 집계 하나뿐 — U17은 다시 세지 않는다(server 시험으로 읽기 문제 수 불변, 웹 시험으로 배지 0개).
- **불변식**(NFR6.174): 묶음 단계 수의 합 = 전체 `stage`·`head` 행 수, 묶음 경과 합 = 그 묶음의 `stage`·`head` 행 막대 경과 합(단위 행 제외 — 이중 합산 없음). 시험은 `tests/u17-gantt-plugin-stages/web/gantt-groups.test.ts`.

## Assumptions & Open Questions

- 없음.
