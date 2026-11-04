# 화면 상세 설계 — 질문

> 입력: `ideation/rough-mockups/wireframes.md`·`user-flow.md`·`wireframes.html`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/practices-discovery/team-practices.md`. 이미 정한 것(AWS 콘솔 계열 스타일, 데스크톱 + 시연 우선, WCAG 2.1 AA 목표, 한국어/영어 전환, 화면 구조)은 다시 묻지 않습니다.

## Q1. [디자인] 상세 시안의 형태

A. 마크다운 명세 + 클릭해 볼 수 있는 HTML 시안(지금의 `wireframes.html`을 발전시켜 모든 상태·상호작용 반영) (제안)
B. 마크다운 명세만
C. Figma 파일로 별도 제작
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [디자인] AWS 콘솔 계열 스타일을 어떻게 맞출지

A. AWS의 공개 디자인 시스템 Cloudscape의 컴포넌트에 화면 요소를 그대로 대응시킴 (접근성 기본 제공, 구현 단계에서 그 라이브러리를 쓰는 전제) (제안)
B. 모양만 비슷하게 따르고 컴포넌트는 직접 만듦
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [디자인] 다크 모드

시연 장소의 조명·프로젝터에 따라 어두운 화면이 더 잘 보일 때가 있습니다.

A. 라이트 모드만 (제안: 일정 고려)
B. 라이트 + 다크 모드 전환
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. [디자인] 최적화할 화면 크기

A. 1280×720 이상 — 프로젝터·화면 공유의 흔한 최소 해상도, 1920×1080에서도 자연스럽게 늘어남 (제안)
B. 1920×1080 기준
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- 시안 형태: 마크다운 명세 + 클릭해 볼 수 있는 HTML 시안(wireframes.html을 발전시켜 모든 상태·상호작용 반영) (Q1)
- 디자인 시스템: AWS 공개 디자인 시스템 Cloudscape 컴포넌트에 화면 요소를 그대로 대응, 구현에서 그 라이브러리 사용 전제 (Q2)
- 테마: 라이트 + 다크 모드 전환 (Q3)
- 화면 크기: 1280×720 이상에 최적화, 1920×1080에서도 자연스럽게 늘어남 (Q4)
- 이미 정한 것 유지: 데스크톱 + 시연 우선, WCAG 2.1 AA 목표, 한국어/영어 전환, 화면 구조(S1~S10, S2-p, S5-a)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
