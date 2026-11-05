# 구성 요소 설계 질문 — 시각화 개선 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR8, NFR1·NFR2·NFR10·NFR11), `inception/user-stories/stories.md`, `inception/refined-mockups/`(승인), `aidlc/spaces/default/codekb/aidlc-atlas/{architecture,component-inventory}.md`(모듈형 모놀리스, 기록 해석은 record-reader만, 앞 단위는 뒤 단위를 가져오지 못함, 뒤 단위가 앞 단위 화면의 숫자 자리(C13)를 채움), `inception/practices-discovery/team-practices.md`.
>
> 이미 정해진 것(묻지 않음): 기록 해석은 record-reader 한 곳(NFR11), 시간 계산은 `shared/time-rules`(C12), 간트·그래프 확대·상세 탭·피드 기본값은 지금 그 화면을 가진 web-u4가 고친다, 도넛·날짜별 비용 선은 U5, 전주 대비·히트맵은 U8.

## Question 1
추적 사슬 만들기와 게이지 계산(FR1)을 어느 구성 요소에 둘까요?

A. 새 구성 요소 하나(서버 "추적 색인" + 화면 "추적 화면"). 지금 단위들 뒤에 붙어 U3·U4를 문으로만 쓰고, 인텐트 상세 추적 탭과 메뉴 "추적"을 채운다 (추천)
B. 지금 U4(의사결정·시간) 안에 넣는다
X. Other (please specify)

[Answer]: A

## Question 2
대시보드 히어로 숫자 넷과 8주 추이(FR2.1)는 어디서 계산할까요?

A. U8(보고·분석)에 둔다. U8은 이미 U3·U4·U5를 쓰고 기간·주 묶음 계산이 있다. 화면은 U8이 대시보드의 새 숫자 자리 "hero"를 채운다 (추천)
B. 새 구성 요소 "가치 지표"를 따로 만든다
X. Other (please specify)

[Answer]: A

## Question 3
공통 색·숫자 카드·스파크라인·게이지 같은 공통 화면 부품(FR3.5, NFR11)은 어디에 둘까요?

A. 앱 틀(app-shell) 안 "시각 부품" 묶음. 모든 화면 단위가 이미 앱 틀을 가져다 쓴다 (추천)
B. 새 공유 폴더(`src/web/shared-ui`)를 만들고 ESLint 경계를 하나 더한다
X. Other (please specify)

[Answer]: A

## Question 4
단계별 `traceability.json`과 판정 표는 언제 읽을까요? (NFR1: 앱 시작 때 읽지 않음)

A. record-reader가 "인텐트 하나의 추적 기록 읽기" 함수를 내놓고, 추적 색인이 처음 필요할 때 그 인텐트만 부른다. 결과는 스냅샷마다 캐시한다 (추천)
B. 다시 읽기 때 모든 인텐트를 함께 읽어 스냅샷에 넣는다(시작이 느려질 수 있음)
X. Other (please specify)

[Answer]: A

## Question 5
인텐트 상세의 추적 탭 내용은 어떻게 끼울까요?

A. web-u4가 탭 다섯의 틀을 갖고, 추적 탭 몸통은 새 숫자 자리(C13 `intentDetail.trace`)로 둔다. 추적 화면 구성 요소가 그 자리를 채우고, 채우는 단위가 없으면 탭을 숨긴다 (추천)
B. 앱 틀에 "상세 탭" 확장점을 새로 만들어 단위마다 탭을 등록한다
X. Other (please specify)

[Answer]: A
