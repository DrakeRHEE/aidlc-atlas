# 관측 설계 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `nfr-requirements/observability-requirements.md`(NFR3.211~214·NFR8.211), team.md(axe 등급 무관 0건), 지금 코드 `src/web/u2-ingestion/TopBar.tsx`(`SettingsMenu`), `node_modules/@cloudscape-design/components/button-dropdown/interfaces.d.ts`.

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 서버 로그 | 변경 없음 | 확산 계산·폭 판정은 로그를 더하지 않는다 |
| 화면 오류 | 공용 감시기(`tests/e2e/helpers/`) | 이 인텐트가 바꾼 화면 전부에서 콘솔 오류·페이지 오류·4xx/5xx 0건. **경고는 기준이 아니다** — 남은 경고는 목록만 코드 요약에(Q3 A) |
| 접근성 | e2e axe 라이트·다크 | 플러그인 확산 탭(줄 있음·빈 상태), 900px의 대시보드·인텐트 목록(사이드바 접힘) — 등급 무관 0건 |
| 확산 요청 실패 | 탭 안 오류 알림 + 다시 시도(형제 탭과 같음) | 다른 탭 영향 없음 |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱 |

## 설정 메뉴의 "마지막 읽기" (NFR3.212 — 후보 확정)

**정정(검토 R-1)**: `ButtonDropdown` 항목의 `description`은 설치된 버전에서 **`@deprecated Has no effect`**다(`button-dropdown/interfaces.d.ts:333~335`) — 화면에도 접근성 트리에도 나타나지 않으므로 쓸 수 없다. 실제로 그려지는 것은 **`secondaryText`**("Further information about the action that appears below the label", 같은 파일 327행과 37·49행 설명)다.

**확정**: "기록" 묶음의 `[다시 읽기]` 항목에 **`secondaryText`로 마지막 읽기 줄**을 붙인다(`마지막 읽기 10:42` / `읽은 적 없음`).

- 읽히는가: `secondaryText`는 라벨 아래에 **실제로 그려지는 글자**이므로 보이고 읽힌다.
- 조작으로 오해되지 않는가: 그 자체는 조작 대상이 아니고(항목의 보조 글자), **비활성 항목을 새로 만들지 않으므로** 화살표 이동 대상 수가 늘지 않는다.
- 뜻이 맞는가: "다시 읽기"에 "마지막 읽기 10:42"는 그 조작에 대한 정보라 어색하지 않다.
- **test id는 옮길 수 없다**: 항목의 `dataAttributes`는 `"testid" 키가 예약`이라 `data-testid`를 붙일 수 없다(같은 파일 25행). 그래서 옮긴 시험은 **열린 메뉴 안의 글자로** 같은 내용을 확인한다(`마지막 읽기 …`·`읽은 적 없음` 문구 그대로) — 선택자만 바뀌고 단언 수·확인 내용은 그대로다. 옮긴 시험마다 **메뉴를 먼저 여는 단계**가 붙는다(항목은 열렸을 때만 DOM에 있다).

## 900px 측정 (NFR3.213~214)

| 무엇 | 어떻게 |
|---|---|
| 문서 가로 스크롤 없음 | 폭 900에서 `document.scrollingElement.scrollWidth <= clientWidth` — 대시보드(`/`), 인텐트 목록(`/explore`), 플러그인 적용 현황 탭, 보고 플러그인 확산 탭 네 화면 |
| 표는 자기 안에서만 스크롤 | 같은 폭에서 표 컨테이너의 `scrollWidth > clientWidth`가 되어도 문서는 넘치지 않음을 함께 단언 |
| 시작 버튼 한 줄 | 폭 900 대시보드에서 `[시연 시작]` 요소 높이가 한 줄 높이 |
| 기준선 | **코드 생성 첫 단계**에서 폭 900으로 위 네 화면을 재어 지금 무엇이 넘치는지 코드 요약에 적는다 |

## 문구 (NFR8.211)

- 새 키 ko·en: 탭 이름(`플러그인 확산` / `Plugin spread`), 표 열 이름(조직·플러그인·채택·확인 불가), `— (분모 0)`, 빈 상태 `합성된 플러그인 없음`.
- 기존 키 불변(마지막 읽기 문구는 그대로 옮긴다).

## Assumptions & Open Questions

- 없음.
