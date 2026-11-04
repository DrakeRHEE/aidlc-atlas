# CI Pipeline 질문

> 입력: U1~U8 `infrastructure-design/cicd-pipeline.md`(GitHub Actions 작업 `verify`·`audit`, Node 22·24, 관문, 무료 시간), `construction/build-and-test/{build-and-test-summary.md, test-results.md}`, team.md(Way of Working, Testing Posture, Code Style, Deployment).
>
> 이미 정해진 것(묻지 않음): CI 도구는 **GitHub Actions**(origin `DrakeRHEE/aidlc-atlas`), 브랜치는 **트렁크 기반 `main`**, 관문은 `npm run verify`(린트·타입·샘플 기록 검사·시험·커버리지·끝-끝·묶음 검사)와 `npm run audit`, Node 22·24, 산출물 저장소는 없음(로컬 실행, 컨테이너 이미지 없음), 비밀 값 없음(`permissions: contents: read`).

## Question 1
team.md Code Style에는 "린트·포맷 검사는 GitHub Actions에서 돌고, 실패하면 병합(`main` 반영)을 막는다"고 적혀 있습니다. 그런데 이 프로젝트는 로컬에서 `main`에 병합한 뒤 푸시하므로, GitHub Actions는 병합 **뒤에** 도는 확인용입니다. 비공개 저장소의 GitHub Free에서는 브랜치 보호로 병합을 강제할 수도 없습니다. 어떻게 할까요?

A. 지금 방식 유지: 병합을 막는 관문은 병합 전 로컬 `npm run verify`이고, GitHub Actions는 병합 뒤 확인용. Actions가 실패하면 다음 작업 전에 바로 고친다(fix-forward). team.md 문구를 이 사실에 맞게 고쳐 둔다 (추천)
B. Actions가 병합을 실제로 막게 바꿈: 작업마다 브랜치를 푸시하고 PR + 필수 검사로 병합(저장소를 공개로 바꾸거나 유료 요금제가 필요)
C. A와 같되 team.md 문구는 그대로 둠
X. Other (please specify)

[Answer]: A

## Question 2
첫 GitHub Actions 실행이 `main`에서 통과하면 시연용 태그를 붙일까요? (태그 푸시는 GitHub에 올라가는 일입니다)

A. 통과하면 `v0.1.0` 태그를 붙여 푸시한다 (추천)
B. 태그는 나중에 시연 직전에 직접 붙인다
X. Other (please specify)

[Answer]: A
