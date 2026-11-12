# 디자인 시스템 대응 — 상황 브리핑과 화면 스타일 규격

> 입력: `mockups.md`, `interaction-spec.md`, `inception/user-stories/stories.md`(US5·US6·US9), `inception/requirements-analysis/requirements.md`(FR5·FR6·NFR7·NFR8), 참고 자료 `2026-11-12-style-guide.md`(2장 토큰, 3장 부품), 확정 팀 관행 `inception/practices-discovery/team-practices.md`(Code Style: 값은 토큰 파일에서만, 새 CSS·폰트·아이콘·차트 라이브러리 금지).
>
> 디자인 시스템은 Cloudscape와 기존 비주얼 킷(`src/web/app-shell/visual/`)이다. 대체하지 않고 그 위에서 다듬는다. 직접 CSS는 아래 토큰만 쓴다(SG-2·3·7). 토큰 파일 이름은 FD다. 아래에서는 `atlas-tokens.css`라는 자리표시 이름을 쓴다.

## 1. 토큰

### 1.1 간격 (SG-1·2)

| 토큰 | 값 | Cloudscape | 이번 화면에서 쓰는 곳 |
|---|---|---|---|
| `--atlas-space-xxs` | 4px | `xxs` | 라벨 ↔ 값(KPI 줄), 근거 표의 id ↔ 이름 |
| `--atlas-space-xs` | 8px | `xs` | 숫자 ↔ 델타 칩, 배지 ↔ 글자, 아이콘 ↔ 글자 |
| `--atlas-space-s` | 12px | `s` | 특이점 줄 사이, 브리핑 안건 사이 |
| `--atlas-space-m` | 16px | `m` | 브리핑 카드 안 묶음 사이(요약 ↔ 안건 ↔ 특이점 ↔ 다음 결정) |
| `--atlas-space-l` | 20px | `l` | 페이지의 컨테이너 사이(고정, `SpaceBetween size="l"`) |
| `--atlas-space-xl` | 24px | `xl` | 페이지 머리 ↔ 본문 |
| `--atlas-space-xxl` | 32px | `xxl` | 대시보드의 "팀 상황" 줄 위(드묾) |

허용 예외는 둘뿐이다: 테두리 1px, 배지·칩 안쪽 여백 `0 6px`.

### 1.2 글자 (SG-3~6)

| 토큰 | 크기/줄 높이 | 굵기 | 이번 화면에서 쓰는 곳 |
|---|---|---|---|
| `display` | 32/40 | bold | 대시보드 히어로 숫자, 보고 "직전 기간 대비" 숫자 |
| `metric` | 24/30 | bold | 인텐트 요약 KPI 줄, 보고 기간 요약, 절감 추정, 비용 합계 |
| `h1` | `Header variant="h1"` | | 페이지 제목 |
| `h2` | `Header variant="h2"` | | 컨테이너 제목("브리핑", "특이점", "팀 상황") |
| `h3` | `Header variant="h3"` | | 브리핑 한 줄 요약, 브리핑 안의 소제목(주요 안건·특이점·다음 결정) |
| `body` | 14/20 | normal | 본문, 표, 안건 문장, 숫자 옆 단위 |
| `small` | 12/16 | normal | 생성 시각·모델·비용, 버린 문장 수, 배지, 칩, 축 라벨, 히어로 라벨(굵게) |

없애는 값: 11px, 13px, 18px, 20px, 28px, 0.6em(`u4.css`, `visual-kit.css`, `top-bar.css`, `u7.css`).

### 1.3 색 (SG-7~9)

| 역할 | 원천 | 이번 화면에서 쓰는 곳 |
|---|---|---|
| 중립 | Cloudscape 기본(본문·보조 글자·구분선) | 브리핑 카드 전체(SG-42), 근거 표, 팀 상황 카드 틀 |
| 상호작용 | Cloudscape 파랑 | 링크, 주 버튼([만들기], [보내기], [동의하고 켜기]), 포커스. 데이터 표시에는 쓰지 않음 |
| 의미 고정 | `--atlas-g-*` / `--atlas-t-*`(`semantic-colors.css`) | 심각도 배지, 상태 판정 배지, 결정 종류 배지, 페이즈 점, 델타 칩, 오래됨 배지 |
| 범주 | 차트 범주 팔레트(`theme-values.ts` 정의, 변수로만 사용) | 모델·에이전트·플러그인·사람 레인 |

- hex·rgb 값은 `semantic-colors.css`와 `theme-values.ts` 두 파일에만 있다. SG-7의 11개 파일 값은 변수로 옮긴다. 의미 색 시험의 허용 목록은 0개가 된다(AC5.2.1).
- 남은 충돌 셋을 없앤다(SG-9): 사람 레인 둘째 색 ↔ 인셉션 페이즈 색, 설정 스위치 ↔ 컨스트럭션 페이즈 색, 모델 4번 ↔ 상태 medium(다크). 새 값은 FD가 U28의 조건 (d)(e)로 고른다.
- 새 의미가 셋 생긴다: 심각도(단계 수는 FD), 상태 판정(값은 FD), 오래됨. 기존 의미 색에서 고르고 새 hex를 만들지 않는 것이 출발점이다(FD가 겹침 시험으로 확인).

## 2. 부품 대응

| 화면 요소 | Cloudscape 부품 | 비주얼 킷·앱 부품 | 토큰·규칙 |
|---|---|---|---|
| 페이지 머리 | `BreadcrumbGroup`, `Header variant="h1"` | — | SG-13, `xl` |
| 본문 폭 | `AppLayout` `maxContentWidth` 또는 앱 틀 래퍼(FD) | 지금 `DASHBOARD_MAX_WIDTH` → 모든 화면 | SG-14, 1440px |
| 페이지 세로 배치 | `SpaceBetween size="l"` | — | SG-1 |
| 상단 표시줄 접힘 | `ButtonDropdown`(설정 메뉴) | `#atlas-top-bar`(`top-bar.css`) | SG-15, 1024px |
| 샘플 안내 | `Popover` + `Alert type="info" dismissible` | u7 샘플 모드 알림(배너 대체) | SG-16 |
| 히어로 카드 | `Container`, `ColumnLayout` | `HeroMetricCard`, `Sparkline`, `DeltaChip` | SG-17~21, `display`·`small` |
| KPI 줄 | `Container`, `ColumnLayout variant="text-grid"` | `MetricCard` | SG-5, `metric`·`body` |
| 배지 | `Badge`(채움) / 엷은 판(직접 CSS, 토큰만) | `StatusBadge`, `DecisionKindBadge`, `AdoptionBadge`, `PluginStageBadge` | SG-22·23, 모서리 4px, 높이 20px |
| 표 | `Table variant="full-page"` / `"embedded"`·`"borderless"`, `stickyColumns` | `TraceGauge` | SG-25~28 |
| 차트 | Cloudscape 차트(기존) | 기존 SVG 차트(간트·그래프·히트맵) | SG-29~34 |
| "표로 보기" | `Button variant="inline-link"` | TableViewToggle(새, 작은 공용 부품) | SG-36, Q4 A |
| 내보내기 | `ButtonDropdown` | u8 내보내기 | SG-35 |
| 인텐트 상세 머리 | `KeyValuePairs` | StageStrip(새) | SG-24 |
| 브리핑 카드 | `Container`, `Header variant="h2"`, `Button`, `ExpandableSection`(근거), `Spinner`, `Alert` | BriefingCard(새), 엷은 배지 "AI 생성" | SG-40~43, 중립 색 |
| 특이점 목록 | `Container` 안 목록, `Link` | AnomalyList(새), 심각도 배지 | SG-22, `s` |
| 동의·미리보기 | `Modal`, `KeyValuePairs`, `ExpandableSection`, `Box variant="code"` | ConsentModal·PreviewModal(새) | Q5 A |
| 팀 상황 | `Cards` | SpaceStatusCards(새) | SG-10 |
| 용어 풀이 | `Popover` | GlossaryPopover(새) + 용어집(ko·en) | US11 |
| 빈 상태 | `Box` + `Icon` | `EmptyStateKit` via `LazyEmptyState` | SG-39 |
| 아이콘 | `Icon`만 | — | SG-12, 이모지 없음 |

## 3. 묶음 크기와 지연 청크 (NFR8, 팀 관행 Q8 A)

- 진입 묶음 한도는 709,610B(CI 숫자)이고, 지금 CI 기준 여유는 778B다. 새 부품은 진입에 넣지 않는 것을 기본으로 한다.
- BriefingCard·AnomalyList·PreviewModal·ConsentModal·SpaceStatusCards·GlossaryPopover는 지연 청크(이름 FD, 예: `briefing`)로 불러온다. 진입 쪽에는 자리(경계)만 둔다(U28 `LazyEmptyState`와 같은 방식).
- 토큰 파일은 CSS 변수라 진입에 들어간다. 값이 늘면 그만큼 진입이 커지므로, 토큰 정의는 새 변수 14개(간격 7, 글자 7) 안팎이다. 실측은 FD·NFR Design이 한다.
- Bedrock 클라이언트는 서버 전용이고, 진입 금지 문자열 검사로 막는다(AC4.6.4).

## 4. 새로 만드는 것과 바꾸는 것

| 종류 | 이름 | 비고 |
|---|---|---|
| 새 부품 | BriefingCard, AnomalyList, ConsentModal, PreviewModal, SpaceStatusCards, TableViewToggle, StageStrip, GlossaryPopover | 모두 Cloudscape 부품의 조합, 새 라이브러리 없음 |
| 새 토큰 | 간격 7, 글자 7 | 파일 이름 FD |
| 바꾸는 부품 | HeroMetricCard, Sparkline, DeltaChip, 배지 넷, MetricCard, 상단 표시줄, 샘플 안내, 내보내기, 의사결정 그래프·피드, 간트, 히트맵, 도넛·ShareBars, 설정 양식 | "같은 부품을 고쳐서 모든 화면이 함께 바뀌게"(스타일 가이드 5장) |
| 바꾸지 않는 구조 | U19 마스터-디테일, U17 간트 묶기, U18 카드 규격 | 다듬기만(NFR5) |

## Assumptions & Open Questions

- [assumption] 엷은 배지의 배경은 `color-mix()`로 만든다. 스타일 가이드 5장이 허용한 CSS 기능이고 새 라이브러리가 아니다.
- [assumption] 새 부품은 기존 단위 폴더 관행(`u<n>-<이름>`)에 둔다(팀 관행 Q10 A). 어느 단위 폴더인지는 Units Generation이 정한다.
- [open — Functional Design] 토큰 파일 이름과 기존 `visual-kit.css`와 나누는 방법, 본문 폭을 거는 자리(AppLayout 속성인지 앱 틀 래퍼인지), 심각도·상태 판정·오래됨의 색.
