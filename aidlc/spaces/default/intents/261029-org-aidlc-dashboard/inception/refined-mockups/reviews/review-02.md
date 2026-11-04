## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-10-31T11:54:43Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 1. 화면별 시안 (S2, S2-p, S3, S6, S7, S9, S10) | 로딩, 비어 있음, 읽기 실패, 일부 실패 상태가 S1과 S4 일부만 구체적으로 정의돼 있다. S2, S2-p, S3은 상태 목록이 아예 없다. S6 검색 결과 없음, S7 일부 하니스만 제외된 경우, S9 읽기 실패, S10 출처 읽기 실패 화면은 문구와 행동이 없다. 개발자가 화면별로 추측해 구현하게 된다. | 화면별로 로딩, 비어 있음, 오류, 일부 실패 상태를 표로 정리한다. 각 상태에 문구와 사용자가 취할 행동(버튼)을 적는다. S1 패턴을 공통 규칙으로 선언해도 된다. | Unresolved |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S8 사내 도구·플러그인 (카탈로그 등록·수정·삭제) | 사용자 스토리 리뷰에서 받아들인 위험 "US4.1 행위자 불명"이 UI에서 풀리지 않았다. 로컬 단일 사용자 앱에서 누가 카탈로그를 바꿀 수 있는지, 권한 구분이 없는 것인지 적혀 있지 않다. 변경 내용이 어디에 저장되는지(앱 전용 폴더인지, 팀과 공유되는지)와 다른 사람 기록과 섞이는지도 없다. | 카탈로그 편집 주체(현재는 이 컴퓨터의 사용자 한 명, 권한 구분 없음 등)와 저장 위치를 시안에 명시한다. 아니면 열린 질문으로 남겨 다음 단계에서 정하게 한다. | Unresolved |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S5-a 참여자별 의사결정 그래프 | 봇이나 자동 계정 처리가 화면에 없다. 레인은 사람, AI 리뷰어(회색), 미확인뿐이다. 봇 커밋이 사람 레인이나 "미확인" 레인에 섞일 때의 표시와 재분류 방법이 정해지지 않았다. | 봇 계정을 어느 레인에 어떻게 표시할지(예: 별도 회색 레인 + 배지)와 수동 재분류 경로를 한 줄로 정한다. | Unresolved |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S10 설정 (데이터 출처) | 같은 프로젝트로 합쳐진 출처 "표시"만 있다. 저장소 주소 표기 차이(https/ssh, .git 접미사)로 잘못 합쳐지거나 잘못 나뉜 경우에 사용자가 확인하고 고치는 흐름이 없다. 받아들인 위험인 원격 주소 정규화가 UI에서 해소되지 않았다. | 합쳐진 출처의 원래 주소 목록을 보여준다. "합치기 해제" 또는 "수동으로 합치기" 동작을 둘지 정하거나, 범위 밖이라고 명시한다. | Unresolved |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 0. 공통 (화면 크기) 및 accessibility-checklist.md > 확대 | 이 단계가 만들어야 하는 반응형 명세가 "1280 이상, 1920까지 늘어남" 한 줄뿐이다. 접근성 점검표는 200% 확대(CSS 폭 약 640px) 때 내용 손실이 없어야 한다고 하는데, 그 폭에서 레이아웃이 어떻게 바뀌는지(사이드 메뉴 접힘, 카드 열 수, 표 가로 스크롤)는 정의돼 있지 않다. | 1280 미만과 확대 시 동작을 간단히 정한다(메뉴 접힘, 카드 2열 등). 또는 200% 확대 기준을 "1280px 화면 기준 확대"로 좁혀 모순을 없앤다. | Unresolved |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 화면 전반 (조직 표, 인텐트 표 등) | 한국어와 영어 전환 시 긴 영문 이름이나 사람 이름의 줄임, 줄바꿈 규칙이 없다. 표의 정렬 기본값과 페이지 크기도 S4 외에는 정해져 있지 않다. | 긴 텍스트는 말줄임과 툴팁 등으로 처리한다고 공통 규칙에 한 줄 추가한다. 표별 기본 정렬과 페이지 크기도 정한다. | Unresolved |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > Assumptions & Open Questions | 스토리 US1.4, US2.8과 Could 스토리 US5.5~5.8이 시안이나 상호작용 명세에 언급되지 않는다. US2.8은 화면으로 이어지는 부분(근거 "(git)" 표시)이 있어 연결이 필요하다. 의도적 제외인지 누락인지 읽는 사람이 구분할 수 없다. | 스토리별 화면 대응 한 줄 표를 추가하고 제외 항목에는 사유를 적는다(US1.4는 데이터 전용, Could는 이번 범위 밖 등). | Unresolved |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 0. 공통 (AI-DLC 버전 표시) 및 2. 새 기능 | 요청 자체는 충족한다. 버전이 S1, S2-p, S4, S5에 모두 나타나고, 현재 버전은 `.claude/tools/data/aidlc-stamp.json`에서 읽을 수 있음을 직접 확인했다(`frameworkVersion` 2.11.2, `distribution` claude, `harnessDir` .claude). 그러나 인텐트별 "추정" 값이 얼마나 맞는지 기준이 없다. 업그레이드를 커밋하기 전에 시작한 인텐트, 리베이스나 스쿼시 병합으로 커밋 시각이 달라진 경우, 인텐트 시작 시각과 표식 파일 커밋 시각의 어느 쪽을 기준으로 삼는지가 정해져 있지 않다. S5 머리말의 "2.10.4 → 2.11.2 (추정)"처럼 진행 중 변경을 어떻게 판정하는지도 설명이 없다. | 판정 규칙을 한두 줄로 적는다. 예: 인텐트 시작 시각 이전의 가장 최근 표식 파일 커밋 값을 쓰고, 인텐트 기간 중 값이 바뀌면 화살표로 표시한다. 정확하지 않을 수 있는 경우를 "추정" 팝오버에 나열한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > S1 AI-DLC 버전 분포, S4 필터 | 버전 분포표는 "프로젝트 수"를 세는데, 하니스가 여럿인 프로젝트는 하니스별 행에 중복 집계되어 프로젝트 합계와 어긋날 수 있다. 분포 행에서 "확인 불가"와 "버전 정보 없음"(Git 이력 없음)을 같은 행으로 묶는지, S4 필터에 두 값이 별도 선택지인지도 정해져 있지 않다. 이 기능은 확산 담당(P4)이 오래된 버전을 찾으려는 용도라 이 구분이 필요하다. | 분포표의 집계 단위(프로젝트×하니스)를 명시하고 합계 옆에 중복 집계 안내를 둔다. "확인 불가"와 "버전 정보 없음"을 S1 분포표와 S4 필터에서 별도 값으로 정한다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/refined-mockups/mockups.md > 2. 새 기능, Assumptions & Open Questions | 가능 여부 판정의 근거는 타당하다. 현재 버전은 확실히 읽히고, 인텐트별 버전은 기록에 없어 추정이라는 구분이 맞다. 다만 "가능하다"고 결론 내린 부분 중 다른 하니스(Kiro 등)의 표식 파일과 Git 호스팅 출처의 이력 접근은 확인하지 않은 상태다. 이 저장소는 커밋이 아직 없고 표식 파일도 추적되지 않아 이력 추정을 시험해 볼 수 없다. 또 이 기능은 요구사항·스토리에 없는 임시 C19이며, 인셉션 규칙(새 요구사항은 출처를 문서화)에 따라 요청자의 요청이라는 출처만 적혀 있다. | 결론을 "현재 버전은 가능, 인텐트별 버전은 추정으로 가능(미검증 가정 포함)"으로 구분해 적는다. C19의 Must/Should 우선순위와 수용 기준(Given/When/Then)은 Domain Design 이전에 요구사항에 반영한다는 점을 열린 질문에 한 줄 더한다. | New |

> R-01 Reviewer note: 로딩·비어 있음·오류·일부 실패 상태는 여전히 S1과 S4(결과 없음)만 정의되어 있다. 이번 수정에서 추가된 버전 표시도 상태는 0절의 "추정/버전 정보 없음/버전 확인 불가" 세 가지뿐이고, S2·S2-p·S3·S6·S7·S9·S10의 상태는 없다.

> R-02 Reviewer note: S8 카탈로그 등록·수정·삭제의 편집 주체와 저장 위치가 여전히 없다. 이번 수정에서 바뀐 부분이 없다.

> R-03 Reviewer note: S5-a의 봇·자동 계정 표시와 재분류 경로가 여전히 없다.

> R-04 Reviewer note: S10 합쳐진 출처의 확인·수정 흐름이 여전히 없다.

> R-05 Reviewer note: 0절에 1280×720 이상만 있고, 1280 미만 처리는 interaction-spec이 "데스크톱 전용"으로 적은 것이 전부다. 200% 확대 기준(accessibility-checklist)과 1280px 가정이 서로 충돌한다(200% 확대는 실효 폭 640px 안팎이 된다).

> R-06 Reviewer note: 긴 텍스트 처리, 표 기본 정렬 기준은 여전히 공통 규칙이 없다(S4 페이지 크기 20개만 있다).

> R-07 Reviewer note: Assumptions & Open Questions에 US1.4, US2.8, US5.5~5.8 대응 언급이 여전히 없다. 새 버전 표시 가정만 추가되었다.

### Summary

버전 표시 요청은 시안 전반에 반영되었고, 현재 버전을 표식 파일에서 읽는다는 가능 여부 판단도 실제 파일로 확인되어 타당하다. 다만 이전 라운드의 Major 두 건(화면별 상태 정의, S8 편집 주체)과 Minor 다섯 건이 그대로 남아 있고, 인텐트별 추정 값의 판정 규칙이 비어 있다. 열린 Major가 2건이라 판정은 READY이지만, 승인 전에 이 항목들을 함께 검토하기를 권한다.
