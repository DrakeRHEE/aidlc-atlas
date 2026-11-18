# 인프라 명세 — U42 u42-screens-lists-settings

> 입력: 이 단위 NFR 설계 `nfr-design/{performance,security}-design.md`·`logical-components.md`(LC-1~LC-14), `inception/domain-design/components.md`(web-u6·web-u1·web-u2·visual-kit·BriefingScreens), 기능 명세 `functional-design/functional-spec.md`(다섯 화면의 바뀌는 자리), 계약 C53(설정, 바뀌지 않음), 팀 관행 Deployment(로컬 실행만, 127.0.0.1)

**AWS 자원·서버·데이터 파일은 바꾸지 않는다.** UI 단위다.

## 1. 실행 환경

- 앱 데이터 폴더의 파일은 바뀌지 않는다. `briefing.json`·`briefing-controls.json`·`briefing-usage.json`은 U35·U36 그대로다.
- 설정 PUT의 모양은 C53 그대로다. 화면이 [저장] 하나로 같은 필드를 함께 보낼 뿐이다.
- 새 환경 변수는 없다.

## 2. 저장소에 들어가는 것

- 화면 코드·토큰·시험만 바뀐다. 데이터·문서 파일은 바뀌지 않는다.
- README는 바꾸지 않는다. 화면 배치만 바뀌고 사용법은 그대로다.
- 화면 캡처 전/후(다섯 화면 × 라이트·다크 × 1440px)는 Build and Test에서 찍는다. 데모 데이터로만 찍는다. 샘플 모드 모양은 첫 서버, 실제 모드 모양은 둘째 서버에서 찍는다. git이 무시하는 `test-results/` 아래에 두고, 기록에는 표와 파일 이름·해시만 남긴다(NFR12.421, team.md Testing Posture).

## 3. 시험 실행 환경 (e2e)

| 서버 | 포트 | 이 단위에서 보는 것 |
|---|---|---|
| 첫 서버(샘플 모드) | 4781 | 탐색 첫 화면 안내 자리·axe. 트리 320px±2px, 오른쪽 테두리 1px, 트리 칸 높이 = 표 칸 높이 ±2px, 마지막 열 머리가 표 안(NFR3.422). 플러그인 탭 axe. 분모 0 게이지 '—'. 설정(샘플) 입력란 폭 |
| 둘째 서버(흉내) | 4782 | 설정의 실제 모드 모양: 브리핑 컨테이너의 [저장] 하나, 입력란 폭, 켜짐·꺼짐·오류 axe, 통제 청크 불러오기 실패 axe와 [다시 시도] 키보드(cicd-pipeline.md 2절) |

- `playwright.config.ts`는 바꾸지 않는다.
- 둘째 서버의 상태는 공용 도우미로 나눈다. U42 명세의 `beforeEach`는 `resetFakeBriefing`, `afterEach`도 `resetFakeBriefing`이다.
- U42가 `resetFakeBriefing`을 고친다. 프로필(`''`)·리전·모델도 되돌린다(SD-5). 꺼진 채 빈 프로필은 서버가 받는다. 빈 프로필은 켤 때만 거부된다(`consent-rules.ts` 295행).
- 시작 상태는 'none 또는 needs-renewal'로 본다.
- 이 변경에 기대는 명세는 U36 `renewal()` 하나다. 그 PUT에 `profileName: E2E_PROFILE`을 더한다(cicd-pipeline.md 2절 '둘째 서버를 같이 쓰는 명세').
- 첫 서버에서 테마·언어·모드를 바꾸는 장면은 `afterEach`에서 demo·ko·light로 되돌린다(검토 R-03).

## 4. 바깥 호출

없다. 시험은 데모 데이터와 가짜 포트만 쓴다. CI에 AWS 자격 증명이 없다(그대로).
