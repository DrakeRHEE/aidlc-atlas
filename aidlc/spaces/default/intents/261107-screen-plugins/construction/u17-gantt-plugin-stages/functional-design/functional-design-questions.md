# 기능 설계 질문 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `inception/units-generation/unit-of-work.md`(U17), `inception/user-stories/stories.md`(AC6.1.1~AC6.2.5·AC8.1.1~AC8.1.2·AC13.1.3), `inception/refined-mockups/mockups.md`(7절), `inception/requirements-analysis/requirements.md`(FR6·FR8), `inception/contract-design/contract-summary.md`(C35·C30), 지금 코드 `src/server/u4-decisions-time/`·`src/web/u4-decisions-time/timeline/`, 샘플 데이터(`demo/workspaces/{orders,insights,studio}`).
>
> 묻지 않고 정해 두는 것(앞 단계·코드가 확정):
> - 귀속은 **슬러그로만**(FR6.1), 플러그인 이름·페이즈는 그래프 노드에서 읽고 지어내지 않는다(C35). 네 경우의 표시(FR6.3 표)와 그래프 읽기 실패(AC6.2.5)도 확정.
> - 플러그인 행의 페이즈는 **노드 `phase`**가 정한다(C35 — 상태 파일 체크리스트 묶음과 다르면 노드가 이긴다). 기존 `StageRun.phase`의 출처는 바꾸지 않는다.
> - 접힌 페이즈 머리의 "경과"는 지금 단계 머리(`headBar`)와 같은 정의 — 그 페이즈 행들의 **경과 합**이다(겉보기 구간이 아니라 합, 지금 코드와 같은 뜻).
> - 처음에는 모두 펼침, 머리 버튼·Enter·Space로 접고 펼치기, 한 줄 행, 막대·대기 빗금·표로 보기·포커스 툴팁 불변(시안 7절).
> - 귀속 입력은 **인텐트 기록이 있는 그 워크스페이스의 `.claude` 그래프 노드**다(unit-of-work). 샘플은 바꾸지 않는다 — studio `261103-prd-pilot`이 돈 플러그인 단계(AC13.1.3)와 계획된 단계(AC6.2.2)를 이미 갖고 있다.

## Question 1

페이즈를 알 수 없는 행은 어느 묶음에 넣을까요? (지금 코드에서 상태 파일의 다섯 페이즈 묶음 밖에 적힌 단계나 옛 기록의 행은 페이즈가 `null`이고, 화면에서 "기타" 색으로 그려집니다.)

A. **맨 끝에 "기타" 머리를 하나 두고 그 아래 모은다**(다섯 페이즈 머리와 같은 모양, 접고 펼치기도 같음). 지금의 "기타" 라벨을 그대로 쓰므로 바뀌는 글자가 없다 (추천)
B. 머리 없이 다섯 묶음 뒤에 그냥 이어 붙인다(묶이지 않은 행)
C. 첫 묶음(이니셜라이제이션) 앞에 "기타" 머리를 둔다
X. Other (please specify)

[Answer]: A

## Question 2

플러그인 노드의 `phase`가 다섯 페이즈(이니셜라이제이션·아이데이션·인셉션·컨스트럭션·오퍼레이션) 중 어느 것도 아닐 때는 어떻게 할까요? (플러그인 작성자가 임의의 페이즈 이름을 쓸 수 있습니다. 지금 샘플은 모두 `operation`입니다.)

A. **Question 1의 "기타" 묶음에 넣는다**(색도 "기타"). 다섯 페이즈 색·순서를 흔들지 않고, 모르는 값을 새 페이즈처럼 보이게 만들지 않는다 (추천)
B. 그 이름으로 새 묶음 머리를 만들어 다섯 묶음 뒤에 붙인다(색은 "기타")
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 두 질문의 답은 판정표(BR)와 시험으로 고정한다. 인셉션 문서는 승인 뒤라 고치지 않는다.
