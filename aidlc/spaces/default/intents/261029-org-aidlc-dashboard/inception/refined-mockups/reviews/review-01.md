## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-10-31T10:02:38Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 1. 화면별 시안 (S2, S2-p, S3, S6, S7, S9, S10) | 로딩, 비어 있음, 읽기 실패, 일부 실패 상태가 S1과 S4 일부만 구체적으로 정의돼 있다. S2, S2-p, S3은 상태 목록이 아예 없다. S6 검색 결과 없음, S7 일부 하니스만 제외된 경우, S9 읽기 실패, S10 출처 읽기 실패 화면은 문구와 행동이 없다. 개발자가 화면별로 추측해 구현하게 된다. | 화면별로 로딩, 비어 있음, 오류, 일부 실패 상태를 표로 정리한다. 각 상태에 문구와 사용자가 취할 행동(버튼)을 적는다. S1 패턴을 공통 규칙으로 선언해도 된다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S8 사내 도구·플러그인 (카탈로그 등록·수정·삭제) | 사용자 스토리 리뷰에서 받아들인 위험 "US4.1 행위자 불명"이 UI에서 풀리지 않았다. 로컬 단일 사용자 앱에서 누가 카탈로그를 바꿀 수 있는지, 권한 구분이 없는 것인지 적혀 있지 않다. 변경 내용이 어디에 저장되는지(앱 전용 폴더인지, 팀과 공유되는지)와 다른 사람 기록과 섞이는지도 없다. | 카탈로그 편집 주체(현재는 이 컴퓨터의 사용자 한 명, 권한 구분 없음 등)와 저장 위치를 시안에 명시한다. 아니면 열린 질문으로 남겨 다음 단계에서 정하게 한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S5-a 참여자별 의사결정 그래프 | 봇이나 자동 계정 처리가 화면에 없다. 레인은 사람, AI 리뷰어(회색), 미확인뿐이다. 봇 커밋이 사람 레인이나 "미확인" 레인에 섞일 때의 표시와 재분류 방법이 정해지지 않았다. | 봇 계정을 어느 레인에 어떻게 표시할지(예: 별도 회색 레인 + 배지)와 수동 재분류 경로를 한 줄로 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S10 설정 (데이터 출처) | 같은 프로젝트로 합쳐진 출처 "표시"만 있다. 저장소 주소 표기 차이(https/ssh, .git 접미사)로 잘못 합쳐지거나 잘못 나뉜 경우에 사용자가 확인하고 고치는 흐름이 없다. 받아들인 위험인 원격 주소 정규화가 UI에서 해소되지 않았다. | 합쳐진 출처의 원래 주소 목록을 보여준다. "합치기 해제" 또는 "수동으로 합치기" 동작을 둘지 정하거나, 범위 밖이라고 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 0. 공통 (화면 크기) 및 accessibility-checklist.md > 확대 | 이 단계가 만들어야 하는 반응형 명세가 "1280 이상, 1920까지 늘어남" 한 줄뿐이다. 접근성 점검표는 200% 확대(CSS 폭 약 640px) 때 내용 손실이 없어야 한다고 하는데, 그 폭에서 레이아웃이 어떻게 바뀌는지(사이드 메뉴 접힘, 카드 열 수, 표 가로 스크롤)는 정의돼 있지 않다. | 1280 미만과 확대 시 동작을 간단히 정한다(메뉴 접힘, 카드 2열 등). 또는 200% 확대 기준을 "1280px 화면 기준 확대"로 좁혀 모순을 없앤다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 화면 전반 (조직 표, 인텐트 표 등) | 한국어와 영어 전환 시 긴 영문 이름이나 사람 이름의 줄임, 줄바꿈 규칙이 없다. 표의 정렬 기본값과 페이지 크기도 S4 외에는 정해져 있지 않다. | 긴 텍스트는 말줄임과 툴팁 등으로 처리한다고 공통 규칙에 한 줄 추가한다. 표별 기본 정렬과 페이지 크기도 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > Assumptions & Open Questions | 스토리 US1.4, US2.8과 Could 스토리 US5.5~5.8이 시안이나 상호작용 명세에 언급되지 않는다. US2.8은 화면으로 이어지는 부분(근거 "(git)" 표시)이 있어 연결이 필요하다. 의도적 제외인지 누락인지 읽는 사람이 구분할 수 없다. | 스토리별 화면 대응 한 줄 표를 추가하고 제외 항목에는 사유를 적는다(US1.4는 데이터 전용, Could는 이번 범위 밖 등). | New |

### Summary

시연 흐름, 시간대와 UTC 표시, 잘린 줄 처리, 내보내기 내용, 시연 장면 8개 고정 표 등 UI에 속하는 받아들인 위험은 대체로 시안에 반영됐고 접근성과 Cloudscape 대응도 구체적이다. 남은 문제는 S1 이외 화면의 상태 정의 부족과 카탈로그 편집 주체 미정이다. 둘 다 구현 전에 보완하면 되는 수준이라 READY로 본다.
