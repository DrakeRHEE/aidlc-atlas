# 기능 명세 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단계의 `rules.md`(BR131~BR133), `entities.md`, `functional-design-questions.md`(Q1 A·Q2 A·Q3 A), `inception/user-stories/stories.md`(US10.1·US11.1·US12.1), `inception/refined-mockups/mockups.md`(9절·0절), C39·C34·C8, `inception/requirements-analysis/requirements.md`(FR10·FR11·FR12), `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`(U21).
>
> 맡는 스토리: **US10.1, US11.1, US12.1**. 서버는 새 분석 종류 하나, 화면은 다섯째 탭·좁은 화면 정리·콘솔 확인 확장이다. 이 단위는 **Could**이고 U18·U19에 의존한다(둘 다 끝났다).

## 1. 서버 흐름

```
Governance.aidlcAdoption(snapshotId)  (U16, C34: orgKey·unknown·enabled[])
  + DirectoryQuery.listProjects()     (U3: orgName)
      └─▶ plugin-spread 계산(새 파일, calc/** 밖) ──▶ GET /analytics/plugin-spread (C39)
```

- 계산(BR131.1): 조직마다 `judgeable`(unknown 아님)·`unknownCount`(unknown)를 세고, 플러그인마다 `adopted`를 센다. **켜짐이 하나 이상인 쌍**을 줄로 내고, **판정 가능한 프로젝트가 0인 조직은 C34 열 목록대로 한 줄씩**(adopted 0·judgeable 0) 낸다(검토 R-1 — 확인 불가 프로젝트는 `enabled[]`가 항상 비어서 첫 조건만으로는 AC10.1.2와 시안 9절의 "조직 없음" 줄이 나올 수 없다). 정렬은 `orgName` → `plugin`.
- 라우트(BR131.3): `ANALYTICS_KINDS`에 `plugin-spread` 추가(값 추가만). 모르는 `:kind`는 404, `timeZone` 규칙·409 재시도·`no-store`는 형제 종류와 같다. **기간**은 지금 코드 선례를 그대로 따른다(검토 R-2): `plugin-spread`는 `PERIOD_ANALYTICS`에 넣지 않으므로 `from`·`to`가 **하나라도 있으면 유효한 날짜여도 400**이다(규칙 확산·조직 비교와 같은 동작, 가장 작은 변경).
- `GovernanceDoor`에 `aidlcAdoption`을 더한다 — U8은 여전히 U6의 문만 가져온다(경계 유지). 규칙 확산처럼 `decisions.view()`는 **건너뛴다**. 호출은 스냅샷 확인 뒤 "await 없음" 구간 **앞**에 둔다. U8 시험의 가짜 `GovernanceDoor` 구현에도 같은 메서드를 더해야 한다(검토 R-5).
- 서버는 나누지 않는다: 정수 셋만 보내고 화면이 `3/4 (75%)`·`— (분모 0)` 형식을 만든다(BR131.2, 시안 9절의 퍼센트 포함). 조직 이름을 못 찾으면 다른 분석 화면이 쓰는 "조직 없음" 대체 라벨을 쓴다.

## 2. 화면 흐름

- **플러그인 확산 탭**(BR131.4): `/reports`의 "규칙 확산" 옆 다섯째 탭(id `plugin-spread`, 기간 선택 없음 — 규칙 확산과 같은 방식). 줄마다 `조직 · 플러그인 · 채택률 · 확인 불가`. 분모 0은 `—`(BR131.2). 빈 결과는 "합성된 플러그인 없음", 실패는 탭 안 오류 + 다시 시도.
- **900px 위 표시줄**(BR132.1): `[시연 시작]`은 한 줄 유지(줄바꿈 금지 + 글자 폭 아래로 줄지 않음). 그것만으로 AC11.1.1이 충족되는지 **코드 생성 첫 단계에서 폭 900으로 먼저 확인**한다(검토 R-4). 지금 문구는 `마지막 읽기 …`이고(검토 R-4 — 앞선 초안의 "마지막 읽음"은 오기) 작업 단위가 요구한 대로 `[⚙ 설정]` 메뉴(U14가 만든 것)로 옮긴다: 같은 문구·같은 "읽은 적 없음" 대체값·같은 test id. 메뉴 항목은 **열렸을 때만 DOM에 있으므로** 옮긴 시험마다 메뉴를 먼저 여는 단계가 붙는다(내용 불변, 선택자·절차만). 비활성 항목은 "쓸 수 없음"으로 읽혀 정보 표시로 어색하므로 어떤 Cloudscape 모양으로 담을지는 axe 0건 기준과 함께 NFR 설계에서 확정한다. 읽기 문제 경고는 표시줄에 남는다.
- **900px 사이드바·표**(BR132.2): 경계는 시안 10절이 이미 정한 값 — **1600px 이상 펼침, 900~1599 접힌 상태로 시작**(검토 R-3). `ShellLayout`이 `navigationOpen`을 직접 쥐고 있어 Cloudscape 자체 접힘이 적용되지 않으므로 **초기값만 폭으로 한 번 정하고**(마운트 때 `matchMedia` 1회, resize 리스너 없음) 그 뒤는 사람 조작을 따른다(저장 안 함). 표는 **열 여섯 개를 그대로 두고 표 안에서만 가로 스크롤**한다 — Cloudscape 표가 이미 그렇게 하므로 측정 기준은 "900px에서 **문서**가 좌우로 스크롤되지 않는다(`scrollWidth <= clientWidth`)"이고, 코드 생성 첫 단계에서 그 **기준선을 폭 900으로 실제 측정**해 지금 무엇이 넘치는지 적는다(검토 R-6).
- **콘솔**(BR133.1): 지금 `tests/e2e/u14-polish-fixes/polish.spec.ts`가 실제 브라우저(`channel: 'chromium'`)로 확인하는 감시기를 이 인텐트가 바꾼 화면들(/plugins 탭 넷, /explore, 인텐트 상세 간트, /reports 플러그인 확산)로 **넓힌다** — 지금 `watchProblems`는 그 파일 안의 비공개 함수라 `tests/e2e/helpers/`로 **꺼내고** 새 시험도 같은 `channel: 'chromium'`을 쓴다(검토 R-6). 오류·페이지 오류·4xx/5xx는 0건 기준, **경고는 기준이 아니고 목록만 코드 요약에**(Q3 A).

## 3. 오류·빈 상태

| 상황 | 결과 |
|---|---|
| 확산 요청 실패 | 탭 안 오류 알림 + 다시 시도(형제 탭과 같음) |
| 합성 기록 전무 | `rows: []` → "합성된 플러그인 없음" 빈 상태, 오류 아님 |
| 모르는 `:kind` | 404(지금 규칙 그대로) |
| 잘못된 `from`·`to`·`timeZone` | 400 `INVALID_INPUT`(지금 규칙 그대로) |
| 스냅샷 읽는 중 | 409 `READ_IN_PROGRESS` 뒤 기존 재시도 |

## 4. 바뀌는 시험 (team.md — 값·위치만, 단언 수 유지)

| 대상 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/u8-reports-analytics/server/routes.test.ts`(단언 48) | `ANALYTICS_KINDS`를 돌며 경로·404를 확인 | 열거에 값이 늘어 **루프가 한 번 더 돈다**(단언 수 표기는 그대로, 실행 수만 증가). 새 종류의 응답 모양은 U21 시험에서 |
| `tests/u8-reports-analytics/server/scale.test.ts`(6) | 같은 열거를 돌며 규모 측정 | 같음(한도 불변). 새 종류가 규모 한도를 넘지 않는지 확인 |
| `tests/u8-reports-analytics/server/analytics.test.ts`(19) | 종류별 계산 | 불변(새 계산은 U21 시험) |
| `tests/u8-reports-analytics/web/{reports.test.tsx(44), pages.test.ts(17), i18n.test.ts(9)}` | 탭 넷 전제·경로·문구 | 탭 다섯으로 값만(탭 수·경로 목록·문구 키). 단언 수 유지 |
| `tests/u2-ingestion/web/top-bar.test.tsx`(20) | `top-bar-last-read`가 표시줄에 있음 | **내용째 이동**: 같은 문구·같은 대체값 단언을 **열린 설정 메뉴 안의 글자로** 확인한다 — Cloudscape 항목에는 `data-testid`를 붙일 수 없어(`dataAttributes`의 `testid` 키 예약) test id가 사라지고 선택자만 바뀐다(NFR 설계 R-1). 단언 수·확인 내용 유지 |
| `tests/u14-polish-fixes/web/settings-menu.test.tsx`(21) | 메뉴 세 묶음 | 네 묶음(또는 항목 추가)으로 값만 |
| `tests/e2e/u2-ingestion/ingestion.spec.ts`(34) | 표시줄의 마지막 읽기 | 설정 메뉴를 열고 그 안의 글자로 같은 확인(선택자만) |
| `tests/e2e/u8-reports-analytics/reports.spec.ts`(59) | 보고 탭 흐름 | 새 탭 추가 확인은 U21 e2e에서. 기존 탭 단언 불변 |
| `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` | 900×900 대시보드 배치 | **위험 항목**(검토 R-3): 사이드바가 접히면 900px의 쓸 수 있는 폭이 달라진다 → 다시 돌려 확인하고, 필요하면 값만 이동(단언 수 유지). "불변"으로 가정하지 않는다 |
| `ANALYTICS_KINDS` 소비처 | 종류 스위치 | 값 추가(단언 유지) |

샘플 데이터는 바꾸지 않는다: 확산 줄은 U15·U16이 만든 샘플 적용 상태에서 바로 나온다(studio·orders에 켜짐이 있고 insights는 꺼짐이라, 켜짐이 있는 쌍만 줄로 나오는 Q2 A가 샘플에서 그대로 확인된다).

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Critical 1·Major 2·Minor 3) 반영: 확인 불가 프로젝트의 `enabled[]`가 항상 빈 배열이어서 "쓰는 쌍만"으로는 AC10.1.2가 성립하지 않음을 코드에서 확인하고 판정 가능 0인 조직에 열 목록대로 한 줄씩 내는 두 번째 분기를 넣음(R-1), 기간 값은 지금 코드 선례대로 유효한 날짜여도 400(R-2), 사이드바 경계는 시안 10절의 1600으로 확정하고 U18 900×900 시험을 위험 항목으로 올림(R-3), 실제 문구 "마지막 읽기"·메뉴 열기 절차·AC11.1.1 선확인(R-4), 퍼센트 표시·조직 이름 대체값·decisions.view 건너뜀·가짜 문 갱신·호출 위치(R-5), 900px 기준선 선측정·`watchProblems` 공용화·새 탭 지연 묶음 검토(R-6).
- [assumption] 새 탭 본문을 지연 묶음으로 둘지는 NFR 설계에서 정한다 — 진입 묶음 여유가 약 6.6KB다(702,963B / 한도 709,610B, 검토 R-6).
- [assumption] 설정 메뉴가 "마지막 읽기"를 담는 Cloudscape 모양(비활성 항목 vs 항목 설명 vs 묶음 제목)은 NFR 설계에서 axe 0건 기준과 함께 확정한다.
