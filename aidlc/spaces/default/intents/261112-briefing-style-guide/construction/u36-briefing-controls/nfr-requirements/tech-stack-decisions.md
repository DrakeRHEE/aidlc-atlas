# 기술 선택 — U36 u36-briefing-controls

> 입력: 이 단위 기능 설계, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `package.json`(실행 의존 15개, U35 뒤), 팀 관행(실행 의존은 허락받은 것만, 새 폰트·아이콘·차트·CSS 라이브러리 금지), Q2 A(STS 없음)

## 1. 새 의존: 없음 (NFR7.361)

| 필요 | 쓰는 것 | 까닭 |
|---|---|---|
| 동의·미리보기 모달 | Cloudscape `Modal`(이미 있음. U2 설정, U3 조직 바꾸기, U6 삭제 확인에서 씀) | 초점 가두기·Esc·초점 복귀를 부품이 맡는다 |
| 켜기 스위치 | Cloudscape `Toggle` | 설정 화면의 다른 켜기·끄기와 같은 모양 |
| 전체 JSON 펼침 | Cloudscape `ExpandableSection` + `Box`(고정폭 글자) | 코드 보기 패키지(`@cloudscape-design/code-view`)는 새 의존이라 쓰지 않는다 |
| 막힘 경고 | Cloudscape `Alert`(warning) | U33 실패 Alert와 같은 부품 |
| 엷은 배지·판정 배지 | visual-kit `TintedBadge`(U38 엷은 무게) | 대비 시험이 이미 있다 |
| 설정·장부 저장 | app-settings 섹션 쓰기(원자적 쓰기, 깨진 섹션 규칙, `assertNoSecrets`) | U35 `briefing.json`과 같은 길 |
| 토큰 어림 | U35 `estimateTokens`(순수) | 같은 어림을 미리보기·POST·시험이 함께 쓴다 |
| 계정 번호 | 쓰지 않는다 | Q2 A. STS 클라이언트를 더하지 않는다 |

## 2. 결정과 버린 대안

| 결정 | 버린 대안 | 까닭 |
|---|---|---|
| 동의·켜짐·상한은 새 섹션 `briefing-controls` | `briefing.json`을 판 2로 | 되돌리기 때 입력을 잃지 않는다(NFR6.365) |
| 장부는 새 섹션 `briefing-usage`(시각 목록) | 설정 섹션 안에 합치기 | 장부는 보낼 때마다 쓰고, 설정은 사람이 바꿀 때만 쓴다. 쓰기 빈도가 달라 나눈다 |
| 고정 샘플은 `demo/briefing-samples.json`(서버만 읽음) | 웹 묶음에 넣기 | 진입·청크 크기를 쓰지 않고, 같은 검증기를 지나게 한다 |
| 기간 일수는 코드 상수(1일) | 설정에 두기 | C53 PUT에 없고, Q1 A가 하루를 골랐다. 바꿀 필요가 생기면 상수 하나다 |
