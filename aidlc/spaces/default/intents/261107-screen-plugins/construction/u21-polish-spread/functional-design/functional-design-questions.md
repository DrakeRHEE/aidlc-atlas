# 기능 설계 질문 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `inception/units-generation/unit-of-work.md`(U21), `inception/user-stories/stories.md`(AC10.1.1~AC10.1.2·AC11.1.1~AC11.1.2·AC12.1.1), `inception/requirements-analysis/requirements.md`(FR10·FR11·FR12), `inception/contract-design/contract-summary.md`(C39·C34), 지금 코드 `src/server/u8-reports-analytics/`·`src/web/u8-reports-analytics/`·`src/web/app-shell/ShellLayout.tsx`·`src/web/u1-walking-skeleton/IntentList.tsx`, U16이 만든 `Governance.aidlcAdoption`(C34).
>
> 묻지 않고 정해 두는 것(앞 단계·코드가 확정):
> - 채택률 분자·분모와 "확인 불가 n"은 FR10.1이 확정. 입력은 U16의 C34 요약(`AidlcAdoptionProject`: `orgKey`·`unknown`·`enabled[]`)이라 새 판정도 새 파일 읽기도 없다.
> - 새 경로는 `GET /analytics/plugin-spread`(C39 — `ANALYTICS_KINDS`에 값 추가, 모르는 값 404 규칙 유지, `from`·`to`는 검사만 하고 쓰지 않음).
> - 확산 계산은 `src/server/u8-reports-analytics/` 안 새 파일(`calc/**` 밖)에 둔다. U8은 U6의 문(index)만 가져온다.
> - 900px에서 "시연 시작" 한 줄(AC11.1.1), 사이드바 접힘(AC11.1.2), "마지막 읽음"을 설정 메뉴로 옮김은 확정.
> - 콘솔 오류 0건의 확인 방법은 실제 브라우저(`channel: 'chromium'`) 끝-끝 시험이다.

## Question 1

900px에서 인텐트 표가 잘리지 않게 하는 방법을 둘 중 무엇으로 할까요? (FR11.2가 두 가지를 모두 허용합니다. 지금 표는 Cloudscape `Table`에 6개 열입니다.)

A. **표 안에서만 가로 스크롤**이 생기게 한다(열은 그대로 6개, 표 테두리 안에서 좌우로 밀어 봄). 열이 사라지지 않아 어떤 화면 폭에서도 같은 정보를 볼 수 있고, Cloudscape 표의 기본 동작에 가깝다 (추천)
B. 좁은 화면에서 **열을 줄여 보인다**(예: 핵심 3~4개만 남기고 나머지는 숨김). 가로 스크롤이 없어 손가락·휠 조작이 단순하지만, 숨은 열의 정보는 그 화면에서 볼 수 없다
X. Other (please specify)

[Answer]: A

## Question 2

플러그인 확산 표에 **어느 (조직, 플러그인) 쌍을 줄로 낼까요?** (AC10.1.1은 "채택률은 플러그인마다 한 줄"이라고만 정합니다. 지금 샘플은 조직 3개 × 플러그인 1~2개지만, 실제 규모에서는 조직 × 플러그인이 곱으로 늘어납니다.)

A. **그 조직에서 적어도 한 프로젝트가 그 플러그인을 쓰는 쌍만** 줄로 낸다(켜짐이 0이면 줄이 없음). 표가 의미 있는 줄만 담고, "쓰지 않는다"는 사실은 줄이 없음으로 읽는다 (추천)
B. 조직 × (카탈로그∪도장 이름) **모든 쌍**을 줄로 낸다(켜짐 0이면 "0/4"로 보임). 어느 조직이 어떤 플러그인을 안 쓰는지 한눈에 보이지만, 줄 수가 조직 수 × 플러그인 수로 는다
X. Other (please specify)

[Answer]: A

## Question 3

콘솔 **경고**(warning)도 0건으로 만들까요?

확인한 사실: 인수 기준 AC12.1.1이 요구하는 것(콘솔 **오류**·페이지 오류·4xx/5xx 0건)은 **이미 통과하고 있습니다** — 지난 U14가 실제 브라우저(`channel: 'chromium'`)로 대시보드 첫 화면을 열어 확인하는 시험(`tests/e2e/u14-polish-fixes/polish.spec.ts`)이 지금도 녹색입니다. 요구사항 FR12가 말한 "UI 자료가 관찰한 콘솔 항목"은 오류가 아니라 경고였을 가능성이 큽니다.

A. **오류 0건만 유지한다**(지금 기준 그대로). U21은 그 시험이 새 화면·새 탭에서도 녹색임을 확인하고, 실제 브라우저에서 남은 경고가 있으면 목록만 코드 요약에 적어 둔다 (추천)
B. **경고까지 0건으로 만든다**(새 기준을 더함). 라이브러리가 내는 경고까지 쫓아야 할 수 있어 일이 늘지만 콘솔이 완전히 깨끗해진다
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 세 질문의 답은 판정표(BR)와 시험으로 고정한다. 인셉션 문서는 승인 뒤라 고치지 않는다.
