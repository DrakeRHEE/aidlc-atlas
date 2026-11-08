# 신뢰성 요구사항 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/`(BR131.1~131.2·BR132.2·BR133.1), `inception/requirements-analysis/requirements.md`(NFR6), AC10.1.2·AC11.1.2·AC12.1.1.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.211 | 확산 계산은 어떤 입력에도 던지지 않는다(총함수): 프로젝트 0개·조직 0개·플러그인 목록 비어 있음·모든 프로젝트 확인 불가·조직 키가 디렉터리에 없음에서 모두 줄 목록(빈 배열 포함)을 돌려준다 | 순수 함수 경계 시험 |
| NFR6.212 | 사이드바 초기값은 폭 판정이 실패해도(예: `matchMedia` 없음) 던지지 않고 **펼침**으로 떨어진다(지금 동작과 같음) | 웹 시험(`matchMedia` 미정의 환경) |
| NFR6.213 | 409 재시도: `aidlcAdoption`은 기존 Governance 재시도 규칙(최대 5회) 뒤 409를 던지고, 분석 응답은 그 409를 그대로 전한다 | server 시험(기존 방식 재사용) |
| NFR6.214 | 숫자 일치: 같은 스냅샷에서 확산 응답의 `adopted`·`judgeable`·`unknownCount` 합이 `/plugin-status?kind=aidlc`·프로젝트 칸과 어긋나지 않는다(같은 C34 값에서 나옴) | server 시험(두 경로 값 일치) |
| NFR6.215 | 화면 콘솔 오류 0건: 이 인텐트가 바꾼 화면(/plugins 탭 넷, /explore, 인텐트 상세 간트, /reports 플러그인 확산)에서 콘솔 오류·페이지 오류·4xx/5xx가 0건이다(AC12.1.1). **경고는 기준이 아니다**(Q3 A) — 남은 경고는 목록만 코드 요약에 | e2e(실제 브라우저 `channel: 'chromium'`). **공용화(검토 m-3)**: 지금 `watchProblems`는 `tests/e2e/u14-polish-fixes/polish.spec.ts` 안의 파일 전용 함수이고 다른 e2e는 쓰지 않는다 → `tests/e2e/helpers/` 아래로 꺼낸다. `response >= 400`을 세므로 **일부러 4xx를 내는 시험과 섞이지 않게** 감시는 그 화면으로 이동하기 직전에 시작해 그 화면이 보일 때까지만 본다 |

## Assumptions & Open Questions

- 없음.
