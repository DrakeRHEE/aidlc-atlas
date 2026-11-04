# 기능 설계 — U2 수집 완성 — 질문

> 입력: `inception/units-generation/unit-of-work.md`(U2 정의, 구성 요소 설계 리뷰 R-02·R-03·R-06 해결 위치), `inception/units-generation/unit-of-work-story-map.md`(U2 행: US1.1~US1.3, US1.5~US1.8), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C1, C3, C9, C10, C14, C15, C16), U1 코드 생성 요약(`construction/u1-walking-skeleton/code-generation/code-summary.md`의 "계획과 다른 점" 3번).
>
> 이미 정해진 것은 묻지 않습니다: 읽기 계약(C14), 스냅샷과 바꿔 끼우기(C9), 주 출처 우선순위(로컬 → Git 호스팅), 토큰은 `AIDLC_ATLAS_` 환경 변수 이름만 저장, `https://`만 허용, 자동 읽기 기본 5분(1~1440분), 30초 시간 초과, 한국어/영어 전환.

## Q1. [데이터] 데모의 감사 기록 파일을 어떻게 둘지

U1을 만들 때 확인한 사실: 이 프로젝트의 AI-DLC 보호 장치가 `…/intents/<인텐트>/audit/` 아래에 파일을 쓰는 것을 막습니다. 데모 폴더도 막힙니다(AI-DLC 자신의 감사 기록을 보호하려는 장치). 그런데 U2(감사 기록 읽기 시험)와 U4(의사결정 그래프 시연)에는 데모 감사 기록이 있어야 합니다.

A. 데모 감사 기록을 만드는 스크립트(`scripts/make-demo-audit.mjs`)를 저장소에 두고, 계획에 이름을 적은 명령으로 실행해 데모 폴더에 파일을 만든 뒤 커밋함. 데모는 고정된 파일이라 시연이 늘 같음. 보호 장치가 셸 실행까지 막으면 B로 바꿈 (제안)
B. 데모 감사 기록은 저장소에 두지 않고, 앱이 데모 모드로 시작할 때 원본(`demo/audit-fixtures/`)을 앱 전용 데이터 폴더로 복사해 그곳을 데모 출처로 읽음. 보호 장치와 부딪히지 않지만 데모 출처 위치가 둘로 나뉨
C. 시험은 시험 안에서 임시 폴더에 감사 기록을 만들고, 데모에는 감사 기록을 넣지 않음 — U4 시연 화면이 비게 됨
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [아키텍처] 앱 전용 데이터 폴더 위치 (C16)

A. 운영체제의 사용자 앱 데이터 위치 아래 `aidlc-atlas/` — macOS `~/Library/Application Support/aidlc-atlas`, Linux `${XDG_CONFIG_HOME:-~/.config}/aidlc-atlas`, Windows `%APPDATA%\aidlc-atlas`. 사용자 계정만 읽고 쓰게 권한을 둠(폴더 700, 파일 600). 시험·특수한 경우를 위해 `ATLAS_DATA_DIR`로 바꿀 수 있음. 저장소 안의 경로를 주면 시작을 거부함(실제 데이터 커밋 금지) (제안)
B. 홈 폴더 아래 `~/.aidlc-atlas/` 하나로 통일
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [아키텍처] Git 이력과 Git 호스팅을 다루는 방법

U2는 감사 기록 파일의 최초 커밋 작성자(U3의 사람 연결용)와 버전 표식의 이력(U6용)을 읽고, Git 호스팅 저장소를 내려받아야 합니다(US1.2). U1은 보안을 위해 외부 프로그램(git 명령)을 실행하지 않았습니다.

A. JavaScript로 된 Git 라이브러리(isomorphic-git)를 씀 — 외부 프로그램을 실행하지 않아 저장소 설정의 명령·hook이 돌 위험이 없고, 비밀번호 입력 대기도 없음. 토큰은 요청 머리글로만 넘김. 큰 저장소에서는 git 명령보다 느림(시연 규모에서는 문제없음) (제안)
B. 이 컴퓨터의 git 명령을 보호 설정(저장소 설정 무시, 입력 대기 금지, 시간 제한)과 함께 실행 — 빠르고 기능이 완전하지만 외부 프로그램 실행 예외를 하나 열어야 하고, 이 컴퓨터에 git이 있어야 함
C. Not yet defined
X. Other (please specify)

[Answer]: A
