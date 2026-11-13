# 논리 구성 요소 — U38 u38-shared-components

> 입력: `nfr-design/{performance,security}-design.md`, `nfr-requirements/tech-stack-decisions.md`(NFR4·5·6·9·11·12), `functional-design/{functional-spec,rules,frontend-components}.md`(고친 판), `inception/contract-design/contract-summary.md`(C61), `vitest.config.ts`(PATH_TARGETS 55, 소유 규칙).

## 1. 구성 요소

| ID | 구성 요소 | 파일 | 책임 | 요구 |
|---|---|---|---|---|
| LC1 | 페이지 틀 | `src/web/app-shell/ShellLayout.tsx`(기본 폭), 새 `src/web/app-shell/PageHeader.tsx` | 폭 1440, h1 + 설명 + 행동 + 개수 | BR381.1~381.3 |
| LC2 | 화면 머리 15곳 | functional-spec.md 3절 표의 파일들, 각 단위 `messages.ts`(설명 8쌍) | PageHeader로 옮김, 이동 경로, 목록 표 머리 h2 | BR381.2·381.3, NFR4.381 |
| LC3 | 히어로·수치 카드 | `visual/HeroMetricCard.tsx`, `visual/MetricCard.tsx`, `visual-kit.css` | 순서, 의미 줄 → `aria-describedby`, 고정 틀 136px | BR386.1 |
| LC4 | 스파크라인 | `visual/Sparkline.tsx`, `visual-kit.css` | 두 겹, 마지막 점, 호버·포커스 | BR386.2 |
| LC5 | 델타 칩 | `visual/delta-format.ts`, `visual/DeltaChip.tsx`, `visual/messages.ts` | 표기, 크게, Popover 줄, 엷은 무게 | BR386.3·386.4 |
| LC6 | 배지 | `visual/DecisionKindBadge.tsx`, `visual/StatusBadge.tsx`, 새 `visual/TintedBadge.tsx`, `visual/colors.ts`(판·판 글자 var 참조) | 두 무게, 점선, weight 속성 | BR385.1·385.2 |
| LC7 | 판 색 | `visual/semantic-colors.css`(두 블록), `visual/theme-values.ts`(시험용 표) | 판 44 + 판 글자 22 선언 | BR385.3, security-design.md 2절 |
| LC8 | 배지 사용처 | `u3/PeoplePage.tsx`(출처·봇), `u2/SettingsPage.tsx`(샘플), `u9/TraceListPage.tsx`(도입 전), SelfRepoBadge | Cloudscape 채움 `Badge` → TintedBadge·StatusBadge | BR385.2 |
| LC9 | 표 도우미 | 새 `visual/table-cells.ts`(순수: `EMPTY_CELL`, 숫자 칸 판별·글자), 새 `visual/NumberCell.tsx`(`NumberCell`·`NumberHeader`), `visual-kit.css`(`atlas-num-cell`) | 숫자 정렬, "—" | BR384.2·384.3 |
| LC10 | 게이지 칸 | 새 `visual/gauge-text.ts`(순수: "n/m · p%", 분모 0), 새 `visual/GaugeCell.tsx` | 한 줄 게이지, meter 이름 | BR384.5 |
| LC11 | 표 사용처 | functional-spec.md 4절 표의 파일들 | 변형, 첫 열 고정(1·2), 숫자 칸, "—", 한 줄에 한 번(추적), 조직 탐색 열 폭 | BR384.1~384.6 |
| LC12 | TableViewToggle | 새 `visual/TableViewToggle.tsx`, `visual/messages.ts` | 글자 전환, `aria-controls`, `aria-live` | BR387.1 |
| LC13 | 시험 | 새 `tests/u38-shared-components/{server,web}/`, e2e `tests/e2e/u38-shared-components/`, 시험 도우미 `tintOf` | 아래 3절 | 전부 |
| LC14 | 설정 | `vitest.config.ts`(include 두 줄, PATH_TARGETS +2) | — | NFR9.381 |

```mermaid
flowchart TB
  CSS["semantic-colors.css (판·판 글자 var, 두 블록)"] --> COLORS["colors.ts (var 참조)"]
  TV["theme-values.ts (시험용 hex 표)"] -.시험만.-> T["tests/u38 대비·목록 시험"]
  COLORS --> BADGES["DecisionKindBadge · StatusBadge · TintedBadge · DeltaChip"]
  COLORS --> GAUGE["GaugeCell"]
  SHELL["ShellLayout (폭 1440)"] --> PAGES["화면 15곳"]
  PH["PageHeader"] --> PAGES
  CELLS["table-cells.ts · NumberCell"] --> TABLES["표 사용처"]
  GAUGE --> TABLES
  HERO["HeroMetricCard · MetricCard · Sparkline"] --> PAGES
  TOGGLE["TableViewToggle"] -.U39~U42가 건다.-> PAGES
```

<!-- Text fallback: 판 색 변수는 semantic-colors.css 두 블록에 있고 colors.ts가 var()로 참조해 배지·칩·게이지가 쓴다. theme-values.ts의 hex 표는 시험만 읽는다. ShellLayout과 PageHeader가 모든 화면의 틀과 머리를 맡고, 표 도우미와 GaugeCell이 표 사용처에 쓰인다. TableViewToggle은 이 단위가 만들고 U39~U42가 화면에 건다. -->

## 2. 의존 방향

- 새 부품은 `app-shell`과 `app-shell/visual`에 있고, Cloudscape와 `app-shell/messages`만 가져온다. 라우터·등록·데이터 요청은 가져오지 않는다(기존 visual-kit 경계, NFR11.381).
- 화면 단위는 지금처럼 visual-kit과 app-shell만 가져온다. 새 ESLint 경계는 없다.

## 3. 시험과 커버리지 (NFR9.381~9.383, NFR5.382)

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u38-shared-components/server/*.test.ts` | server | 판 목록·판 hex 계산·대비(S3~S5), 순수 `table-cells.ts`·`gauge-text.ts`, 정적 시험 0건(S6), 화면 설명 메시지(S2) |
| `tests/u38-shared-components/web/*.test.tsx` | web | PageHeader, 히어로 순서·의미 설명, 스파크라인 점·포커스, 칩 크게·Popover, 배지 무게·점선, TintedBadge, GaugeCell meter, NumberCell, TableViewToggle, 화면 h1(불러오는 중·오류, S9), 표 변형 |
| `tests/e2e/u38-shared-components/*.spec.ts` | e2e(Chromium channel) | 15개 화면 머리·폭(1920)·axe 라이트·다크, 넓은 표 첫 열 고정, 카드 높이(900·1280·1600 × ko·en), 스파크라인 크기·위치와 포커스 때 점·테두리(S10b), 추적 목록 한 줄 이유·게이지, 조직 탐색 1440px 열 |

- PATH_TARGETS에 두 줄을 더한다(55 → 57, 소유 `u38-shared-components`): `src/web/app-shell/visual/table-cells.ts`, `src/web/app-shell/visual/gauge-text.ts`.
- 소유 목록은 바꾸지 않는다. `delta-format.ts`(u22)와 `MetricCard.tsx`(u18)의 새 분기는 그 소유 단위의 시험 파일에 기대값을 더한다. 소유 단위 한정 실행에서 각 95% 이상이다(NFR9.382).
- 바뀌는 기존 시험은 functional-spec.md 8절 표다. 코드 생성 첫 단계에서 `expect(` 수를 센다.

## 4. 설계에서 정한 것 (앞 단계와 다른 점)

- 판 글자 색: 라이트의 초록 계열 넷은 `colorChartsGreen700`(`#176702`)이고, `trace-in-progress`는 `colorChartsBlue1700`(`#015b9d`)이다. 지금 글자 색은 판 위에서 4.45·4.22라 못 미친다(security-design.md 2절). 새 hex는 아니고 이미 `theme-values.ts`에 있는 Cloudscape 차트 색이다.
- 판 글자 변수는 기존 `--atlas-t-*`로 충분한 의미에는 두지 않는다(11개만 둠, 진입 절약).
