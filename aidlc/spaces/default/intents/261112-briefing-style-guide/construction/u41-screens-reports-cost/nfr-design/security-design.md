# 보안·접근성 설계 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-requirements/{security-requirements,tech-stack-decisions}.md`(검토 반영판), `functional-design/{rules,frontend-components}.md`, `nfr-design/performance-design.md`, 지금 코드(`u8-reports-analytics/{ReportsPage,SummaryTab}.tsx`, `export/*`, `heatmap/ActivityHeatmap.tsx`, `u5-cost/{format,ShareBars,Ranking}.ts(x)`, `u4-decisions-time/graph/{DecisionGraph,GraphParts}.tsx`, `app-shell/visual/{semantic-colors.css,theme-values.ts}`), 확정 팀 관행(React 글자 자식, 토큰만, axe 등급 상관없이 0건).

## 1. 통제

| 요구 | 통제 |
|---|---|
| NFR2.411 | `<synthetic>`은 `shareName`의 정확 일치 갈래 하나로만 고정 문구가 된다. 그 밖의 이름은 지금처럼 React 글자 자식이다(꺾쇠가 HTML이 되는 길 없음). 새 문구의 자리 채움은 숫자 셋(`{step}`·`{from}`·`{to}`)뿐이다. |
| NFR2.412 | 드롭다운 항목은 지금 `exportAs(format)`를 부른다. 포털은 React 트리 안에서 그리는 DOM 자리만 바꾼다. 그래서 요약 응답, 보고 영역 ref, CSV·Markdown 만들기, `escape.ts`, 파일 이름, 다운로드(`downloadBlob`), 알림이 지금 경로 그대로다. 포털 자리는 `ReportsPage`가 만든 `span` 하나이고, 기록 글자를 담지 않는다. |
| NFR2.413 | 서버·API·CSP·바인딩·저장소를 바꾸지 않는다. `createPortal`은 이미 쓰는 `react-dom`이다. |
| NFR2.414 | 새 색 값은 두 토큰 파일에만 둔다. `semantic-colors.css`에 `--atlas-g-heat-1`~`5`와 `--atlas-t-heat-strong`(두 모드 블록)을 두고, `theme-values.ts`에 같은 값의 항목을 새 배열 `HEAT_COLORS`로 두어 `STYLE_THEME_VALUES`에 잇는다(U37 방식, 파일 순서 시험이 둘을 맞춰 봄). 점 글자 색은 새 토큰을 만들지 않고 지금 고정 토큰 둘을 다시 쓴다. `--atlas-g-mark-outline`(흰색)과 `--atlas-g-mark-text-on-auto`(`#000716`)이다. 막대 폭은 `inlineSize: '41.2%'` 같은 % 글자라 인라인 숫자 규칙(0만 통과)을 지킨다. 막대 길 바탕은 지금 구분선 색 토큰이다. U37 정적 시험 허용 목록은 빈 배열 그대로다. |
| NFR2.415 | 새 시험의 가짜 응답 이름은 시험 파일 안에서 지어낸 것(예: `intent-very-long-name-…`, `model-alpha`)과 `<synthetic>`뿐이다. 코드 요약에 이름 목록을 적고, 자문 코드 검토가 확인한다. |

## 2. 접근성 통제

| 요구 | 통제 |
|---|---|
| NFR3.411 | e2e axe 12회(performance-design.md 5절 표, 모두 1440px, NFR 요구의 다섯 묶음 × 두 테마 + 히트맵 표 보기 × 두 테마). 히트맵 묶음은 axe 전에 `[data-step="1"]`~`[data-step="5"]`가 모두 있는지 단언한다. 데모 기간에 다 없으면 활동 응답(`/api/v1/reports/charts` 계열)을 `page.route`로 바꿔 만든다. 비용 `unpriced-only`는 비용 요약 응답을 가짜로 만든다(금액 없는 행만, `<synthetic>` 포함). |
| NFR3.412 | 드롭다운은 Cloudscape `ButtonDropdown`의 키보드(Enter·Space로 열기, 화살표, Escape)를 그대로 쓴다. 항목을 고른 뒤 Cloudscape는 단추로 포커스를 돌린다. 내보내는 동안 `loading`이면 단추가 비활성이 되어 포커스를 잃을 수 있다. 그래서 내보내기가 끝나면(성공·실패 모두) 단추 요소에 포커스를 둔다. 조건은 셋이다. 단추 ref가 있을 것(포털 자리나 요약 탭이 사라졌으면 하지 않음), 포커스가 body일 것, 아직 같은 요약 탭일 것이다. e2e가 끝난 뒤 `document.activeElement`가 드롭다운 단추인지 본다. 머리 자리 `span`은 요약 탭이 아닐 때 비어 남는다. 빈 `span`은 이름·역할이 없어 화면 읽기와 axe에 영향이 없다. |
| NFR3.413 | 히트맵 단계 색은 performance-design.md 4절 값이다. 대비 시험은 두 토큰 파일의 실제 값을 읽어 `contrastRatio`로 잰다. 단계 1 ≥ 3.1, 모든 단계 ≥ 3.0(배경), 이웃 ≥ 1.3, 단계 3~5 글자 ≥ 4.5다(두 모드). |
| NFR3.414 | 점 글자 색은 `decision-graph` 청크의 선택 표 `MARK_TEXT_TONE: Record<ThemeName, readonly ('outline' \| 'ink')[]>`(사람 1~8 + auto, 아홉 칸)가 정한다. `outline`은 `var(--atlas-g-mark-outline)`(흰색), `ink`는 `var(--atlas-g-mark-text-on-auto)`(`#000716`)다. 그래프는 새 app-shell 훅 `useShellTheme()`으로 모드를 안다. 이 훅은 `useContext(ShellContext)?.theme ?? 'light'`이라, 지금 `ShellProvider` 없이 그래프를 그리는 시험(U4·U11·U27·U37·U40)이 깨지지 않는다(`useShell()`은 제공자 밖에서 예외를 던짐). 표의 값은 아래와 같고, 칸마다 대비가 큰 쪽이다(`node -e`로 잼, 흰색 대비 / `#000716` 대비). 대비 시험이 토큰 파일의 실제 값으로 아홉 × 두 모드를 다시 재고, 표의 쪽이 4.5 이상인지 본다. 자율 점 글자(`MARK_TEXT_ON_AUTO`)와 점 테두리(`MARK_OUTLINE`)는 그대로다. |

점 글자 색 표(라이트 / 다크):

| 레인 | 라이트 색 | 고름 | 대비 | 다크 색 | 고름 | 대비 |
|---|---|---|---|---|---|---|
| 사람 1 | `#00366d` | outline | 12.01 | `#ddf4ff` | ink | 17.72 |
| 사람 2 | `#145d02` | outline | 8.09 | `#9fd673` | ink | 11.84 |
| 사람 3 | `#015b9d` | outline | 7.04 | `#63c6e7` | ink | 10.33 |
| 사람 4 | `#553f03` | outline | 10.01 | `#f7db8a` | ink | 14.83 |
| 사람 5 | `#529ccb` | ink | 6.70 | `#00819c` | outline | 4.55 |
| 사람 6 | `#a32952` | outline | 7.01 | `#f5a2bb` | ink | 10.33 |
| 사람 7 | `#0d7d70` | outline | 5.02 | `#00b09b` | ink | 7.37 |
| 사람 8 | `#892407` | outline | 9.06 | `#ffc4c0` | ink | 13.35 |
| auto | `#7d8998` | ink | 5.67 | `#7d8998` | ink | 5.67 |

다크 사람 5의 흰 글자 4.55는 여유가 작다(짙은 글자는 4.43로 더 낮음). 값이 Cloudscape 토큰에서 오므로, 대비 시험이 4.5 아래로 떨어지면 알린다.
| NFR3.415 | 히트맵 칸 요소(`role="gridcell"`)에는 `title`을 두지 않는다. `title`은 칸 안의 `aria-hidden` 채움 `span`에 둔다. 포커스 줄(`u8-heatmap-focus`)은 `aria-hidden`이고, 기억한 칸이 없으면 비어 있다. 화면 시험이 속성 위치를 본다. |
| NFR3.416 | 보고: 기간 요약(지금 머리 있음)·직전 기간 대비·히트맵 컨테이너 머리가 h2다. 비용: 모델별·에이전트별 비중·일별 비용·순위 컨테이너 머리가 h2이고, 비중 표는 `embedded`에 머리가 없다. 도넛의 `Box h3`는 없앤다. 화면 시험이 h2 수와 이름을 본다. |
| NFR3.417 | 막대(비중 표·순위)는 `aria-hidden`이다. 순위 비중 글자는 `ranking-share.ts`가 만들고(소수 한 자리, <0.1%, 0%, —), 비중 표의 % 글자는 지금 `ShareBars` 규칙 그대로다. |

## 3. 위협과 대응

| 위협 | 대응 |
|---|---|
| 모델 이름에 꺾쇠나 지시문이 들어옴 | 글자 자식으로만 그림, `<synthetic>`만 정확 일치로 바꿈 |
| 포털 자리가 없어 내보내기가 사라짐 | 자리가 없으면 지금 자리에 그림(BR411.1) |
| 비용 청크 실패로 비중을 볼 수 없음 | 표 보기는 진입이라 청크와 상관없이 닿음(BR414.1) |
| 색만으로 히트맵 값을 읽어야 함 | 숫자(단계 3 이상)·포커스 줄·title·이름·표·범례 글자 |

## 4. 기능 설계와 다른 점

- **점 글자 색은 레인별 변수 아홉 × 두 모드 대신, 지금 고정 토큰 둘과 청크 안 선택 표다**(NFR 요구 Q1 A, BR417.1 `change:`). 새 토큰이 없다. 대비 기준은 같다.
- **비용 차트의 지연 자리 시험 id가 자리마다 따로다**(`u5-chart-<보기>-chunk-loading`·`-failed`). 자리가 셋이 되기 때문이다.
- **비용 상태는 진입(`costShell`, 요약만)과 청크(`costChartState`, 일별까지) 두 겹으로 판정한다.** `cost-chart-state.ts`는 옮기지 않는다. 진입으로 옮기면 청크의 `donut-slices.ts`를 진입이 가져오게 되기 때문이다. `centsOf`는 진입의 `cost-view.ts`(`toCents`)로 옮기고 `donut-slices.ts`가 옛 이름으로 다시 내보낸다.
- **일별 비용 컨테이너는 틀째 청크 안이다.** 일별 표는 청크의 일별 요청이 있어야 생기므로 진입에 둘 까닭이 없다(BR414.1 `change:`).
- **내보내기가 끝나면 드롭다운 단추로 포커스를 돌린다.** `loading` 동안 단추가 비활성이 되어 포커스를 잃을 수 있기 때문이다.
