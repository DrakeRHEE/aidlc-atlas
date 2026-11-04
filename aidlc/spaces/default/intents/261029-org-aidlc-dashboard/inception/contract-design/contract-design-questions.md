# 계약 설계 — 질문

> 입력: `inception/units-generation/unit-of-work.md`(U1~U8, 한 프로그램 안의 모듈), `inception/units-generation/unit-of-work-dependency.md`(의존 관계와 연결 지점), `inception/domain-design/components.md`(엔터티 모양), `inception/requirements-analysis/requirements.md`(NFR1 응답 시간, NFR2 `127.0.0.1`, NFR11 기록 형식 격리).
>
> 계약을 정할 경계는 세 종류입니다. (1) 브라우저 화면 ↔ 앱 서버의 JSON API, (2) 서버 안 단위끼리의 함수 호출(읽은 결과 스냅샷, 계층, 사람, 시간 계산 등), (3) 앱이 읽는 바깥 입력인 AI-DLC 2.x 기록 파일과 앱 전용 데이터 폴더의 저장 형식. 기술 스택은 이후 단계에서 정하므로 계약은 언어에 묶이지 않는 모양(OpenAPI, 공유 스키마)으로 씁니다.

## Q1. [아키텍처] 바깥에 약속하는 API가 있는지

A. 없음 — JSON API는 이 앱의 화면만 쓰는 내부 API. 바깥 도구에 약속하지 않으므로 바꿀 때 화면과 함께 바꾸면 됨 (제안)
B. 있음 — 다른 도구나 스크립트도 쓸 수 있게 문서화된 공개 API로 약속
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [아키텍처] 다시 읽기가 끝난 것을 화면이 아는 방식

A. 화면이 짧은 주기(예: 10초)로 서버의 읽기 상태를 물어봄 — 단순하고 시연에 충분 (제안)
B. 서버가 화면에 바로 알림(서버 푸시) — 즉시 반영되지만 연결 관리가 늘어남
C. 화면은 사용자가 새로 고칠 때만 갱신
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [전달] 계약을 누가 소유하는지

A. 제공하는 단위가 소유 — 예: 읽은 결과 스냅샷은 U2, 시간 계산 모듈은 U4. 바꾸려면 소유 단위에서 바꾸고 쓰는 단위를 같은 작업 단위 안에서 맞춤 (제안)
B. 계약을 한 곳(공용 계약 파일)에 모으고 누구든 고침
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [아키텍처] 버전과 깨지는 변경 규칙

A. API 경로를 `/api/v1`로 시작하되 버전은 하나만 유지. 필드 추가는 자유(받는 쪽은 모르는 필드를 무시), 필드 삭제·이름 변경은 서버와 화면을 같은 작업 단위에서 함께 바꿈. 다음 인텐트의 사내 AWS 웹앱으로 옮길 때 v2를 검토 (제안)
B. 버전 표시 없이 시작
C. 처음부터 여러 버전을 함께 유지
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [아키텍처] 오류·시간 초과·재시도

A. 오류 응답은 공통 모양(코드, 사람이 읽는 메시지, 세부). 일부 출처만 실패하면 오류가 아니라 정상 응답에 "일부" 표시와 실패한 출처 목록을 붙임. 화면 요청은 10초가 지나면 실패로 보여줌. 자동 재시도는 하지 않고 다시 읽기 일정(기본 5분)과 [다시 시도] 버튼에 맡김. Git 호스팅은 30초 시간 초과(US1.2) (제안)
B. 화면 요청은 실패하면 자동으로 3번까지 재시도
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [아키텍처] AI-DLC 기록 파일을 읽는 약속

A. 앱이 읽는 파일과 필드를 "읽기 계약"으로 목록화함(상태 파일, 감사 기록 줄 형식, 인텐트 목록, 리뷰 기록, 규칙 파일, 문서 카탈로그, 버전 표식, 플러그인 설정). 목록에 없는 필드는 무시하고, 2.x가 아닌 형식이나 읽을 수 없는 줄은 "읽지 못한 기록"으로 셈. 이 계약은 U2(RecordReader)가 소유 (제안)
B. 목록화하지 않고 구현하면서 필요한 필드만 읽음
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- 바깥 API: 없음. JSON API는 이 앱 화면만 쓰는 내부 API (Q1)
- 갱신 방식: 화면이 10초 주기로 서버의 읽기 상태를 물어봄 (Q2)
- 소유: 계약은 제공하는 단위가 소유. 바꿀 때 쓰는 단위를 같은 작업 단위 안에서 맞춤 (Q3)
- 버전: `/api/v1` 하나만 유지. 필드 추가는 자유(모르는 필드 무시), 삭제·이름 변경은 서버와 화면을 함께 바꿈. 사내 AWS 웹앱으로 옮길 때 v2 검토 (Q4)
- 오류: 공통 오류 모양(코드, 메시지, 세부). 일부 출처 실패는 정상 응답에 "일부" 표시와 실패 출처 목록. 화면 요청 10초 시간 초과, 자동 재시도 없음([다시 시도]와 다시 읽기 일정). Git 호스팅 30초 시간 초과 (Q5)
- 기록 읽기: 읽는 파일·필드를 읽기 계약으로 목록화. 없는 필드는 무시, 2.x 아닌 형식·읽을 수 없는 줄은 "읽지 못한 기록". U2 소유 (Q6)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
