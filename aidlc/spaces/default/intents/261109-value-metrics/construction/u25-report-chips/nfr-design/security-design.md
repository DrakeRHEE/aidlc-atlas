# 보안·품질 설계 — u25-report-chips

> 입력: `construction/u25-report-chips/nfr-requirements/security-requirements.md`(NFR2.251·NFR3.251·NFR3.252·NFR4.251·NFR5.251·NFR7.251·NFR7.252·NFR8.251·NFR9.251·NFR10.251·NFR11.251), `construction/u25-report-chips/functional-design/{functional-spec,rules,frontend-components}.md`(BR231~235), `inception/contract-design/contract-summary.md`(이 단계에서 정정 — C19 확장·C40 `Delta.unit`·C43 `unit`·C44 server-u8 행·C47 좋은 방향 값과 어댑터 정밀화·소유 규칙 예외 목록·열린 항목 닫힘), 기존 시험·설정(`vitest.config.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `eslint.config.js`, `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`, `tests/e2e/helpers/{axe,problems,navigation}.ts`).

## 1. 공격 표면·자료 (NFR2.251·NFR4.251·NFR5.251)

- 새 경로·새 쓰기 없음. 응답 확장은 숫자와 닫힌 열거 값(`state`·`unit`·`goodDirection`)뿐 — 서버는 계산한 값을 그대로 싣고, 화면은 모르는 열거 값을 버린다(칩 없음·중립색·상대 %). 사람 이름·기록 원문이 들어갈 자리 없음.
- 화면의 글자는 전부 React 글자 자식(칩 숫자·지렛대 문구·숨김 문장·팝오버 단서). `dangerouslySetInnerHTML` 없음 — 코드 검토 항목.
- 시험의 응답 치환 값과 16주 규모 세계는 전부 지어낸 값(기존 생성기의 난수 씨앗).

## 2. 접근성 (NFR3.251)

- **칩**: DeltaChip의 상태 낱말은 늘 접근 가능한 글자(백분율 옆에서는 숨김 글자), 기호는 `aria-hidden`. pp 표기도 같은 규칙.
- **히어로 기간 줄**: 칩을 보이는 카드가 있으면 "변화는 직전 8주 대비"가 기간 줄에 들어가고, 그 줄은 히어로 제목 바로 아래(카드보다 먼저 읽힘)에 있다.
- **지렛대 문구**: 보이는 축약형은 `aria-hidden`, 같은 숫자의 문장을 숨김 글자(`atlas-visually-hidden`)로 — `HeroMetricCardProps.secondary`를 문자열에서 ReactNode로 넓혀(호환 확장 — 문자열은 그대로 받음) HeroSlot이 두 토막을 넘긴다.
- **단서 아이콘**: DeltaChip의 팝오버와 ChangeWords의 팝오버는 같은 Cloudscape 부품(`Popover` + `Button variant="inline-icon"`) — Enter·Space로 열고 Esc로 닫으며 포커스는 아이콘에 머문다. 아이콘 이름은 문구 키(ko·en).
- **e2e axe**: 대시보드(히어로 칩 네 상태가 다 보이도록 `/metrics/hero` 응답 치환 — up %p·down 상대 %·none·new)와 보고 요약 탭(결정표 여섯 행이 보이도록 `/reports/trend` 응답 치환 + 비용 팝오버 연 상태)에서 라이트·다크 각각 axe 등급 무관 0건. `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx 0건)와 `ensureNavigationOpen`, `test.use({ channel: 'chromium' })`(U14·U21·U24 선례). 응답 치환은 쓰기가 없어 다른 명세와 상태가 섞이지 않는다.
- **키보드 e2e**: 보고 비용 카드의 단서 아이콘에 Tab으로 가서 Enter로 열고 Esc로 닫으면 포커스가 아이콘에 남는다.

## 3. 배치 측정 (NFR3.252)

- **DOM 위치**: `MetricCard`의 `valueAside`는 값 Box(`awsui-value-large`, `.atlas-number`의 부모) **안**, `.atlas-number` 뒤에 그린다. 값 Box의 다음 형제는 지금처럼 보조 줄(또는 자리표시)이라 U18 시험 (a)·(c)의 읽기 방식이 바뀌지 않는다. 값 Box에는 줄바꿈 없음(`white-space: nowrap`)과 칩 앞 간격 6px만 더한다(새 색 없음).
- **보고 칩**: `TrendLine`이 `MetricCard`의 기존 `secondary`에 칩(또는 ChangeWords)을 넣는다 — 보조 줄 상자(Box small)의 글꼴·줄 높이는 그대로, 상자 높이만 칩 22px로.
- **측정 명세**(`tests/e2e/u25-report-chips/report-chips.spec.ts` — 가칭): 900·1280·1600px × ko·en × 가장 긴 경우(응답 치환: 히어로 `$123,456`·`▲ +12.3%p`·`▲ +2685%`, 보고 en `▲ +2685% (prior 366 days)` + 단서 아이콘), `document.fonts.ready` 뒤 경계 상자로:
  - 히어로 — 네 카드 높이 같음·144px 이하, 칩 세로 중심이 `.atlas-number` 상자 위·아래 사이, 칩 오른쪽 끝 ≤ 카드 안쪽 오른쪽 끝, `.atlas-number` 오른쪽 끝 + 간격 ≤ 칩 왼쪽 끝.
  - 보고 — 카드 높이 96~144px, 칩·아이콘 세로 중심이 보조 줄 상자 안, 오른쪽 끝 ≤ 카드 안쪽 오른쪽 끝.
  - 1600×1000 보고 요약 탭(실제 기간 프리셋 "지난주") — 비용 카드의 변화 표시 상자가 옆 카드 상자와 교차 0.
- U18 `dashboard.spec.ts`의 카드 규격 시험은 **고치지 않고** 녹색이어야 한다(측정 대상 화면에 히어로·보고가 들어 있음).
- 히어로 칩은 지연 묶음(`performance-design.md` 4절)이라, 측정·axe 명세는 칩이 나타난 뒤(`delta-chip` 요소 수 = 기대 수)에 잰다. 칩 묶음 적재 실패를 흉내 낸 화면 시험 하나로 "칩만 사라지고 카드·숫자·기간 줄은 남음"을 확인한다(U24 오류 경계 선례).

## 4. 계약·호환 (NFR7.251)

- 계약 요약 정정은 **이 단계에서 끝냈다**(입력 머리말 참고) — 코드 생성은 정정된 계약을 구현한다.
- 타입: `value-insights.ts`의 `Delta`에 `unit?: 'pct' | 'pp'`, `value-metrics.ts`의 `HeroMetric`에 `delta?: Delta`(타입만 가져옴), `charts.ts`의 `PeriodDelta`에 `goodDirection?: 'up' | 'down'`(글자 그대로 — 다른 계약 파일을 가져오지 않음). visual-kit `delta-format.ts`의 자체 `Delta`에도 `unit?`(visual-kit은 계약을 가져오지 않는 경계 — 같은 모양을 스스로 선언).
- 필수 필드 목록 세 개 불변 — 기존 `*_REQUIRED_FIELDS` 시험이 그대로 통과. 옛 응답 화면 시험: `delta` 없는 히어로 응답 → 칩 0·기존 기간 줄, `goodDirection` 없는 추이 응답 → 칩 중립색.

## 5. 기존 시험 이동 (NFR7.252)

| 기존 시험(소유) | 무엇이 바뀌나 | 옮기는 곳 |
|---|---|---|
| U12 히어로 화면·형식 시험 | 사람 차례 보조 문구 → 지렛대 축약형(대체 경로는 기존 문구 그대로), 비용 값 "$80.61" → "$80", 기간 줄 | 같은 U12 시험 파일에서 기대값만 바꿈(단언 수 유지) |
| U13 `trend-format` 시험의 `deltaText`·`deltaPrefix`·`amountText` | 함수 제거 — 상태 다섯 가지·단서·기간 앞말 확인 | U25 `trend-view` 시험으로 옮김(결정표 행마다, 단언 수 이상) — 남은 `trend-format` 함수 시험은 U13에 그대로 |
| U13 보고 추이 화면·e2e | 변화 줄 텍스트 → 현재 값 + 칩/낱말 | 같은 파일에서 새 표기를 확인(단언 수 유지) |
| U22 `delta-format` 표 | 그대로 통과 | pp 행은 **U22 시험 폴더**에 더함(소유 단위 실행 95% 유지) |
| U18 `MetricCard` 시험 | `valueAside` 없음 = 기존과 같음 | `valueAside` 시험은 **U18 시험 폴더**에 더함 |
| 묶음·설정 시험(`check-bundle-charts`, `vitest-config`) | `REPORT_CHART_FILES` +2, PATH_TARGETS +4 | 기대값만 바꿈(단언 수 유지) |

- 시연 가이드의 대시보드·보고 장면 e2e는 그대로 녹색.

## 6. 문구 (NFR8.251)

- web-u8 진입(`messages.ts`): `u8.hero.periodWithDelta`, `u8.hero.leverage.long`·`.short`·`.sr`. web-u8 지연(`chart-messages.ts`): `u8.trend.period.week`·`.days`, `u8.trend.noteLabel`. visual-kit: `u10.visual.delta.ppValue`(ko "{value}%p", en "{value} pp" — DeltaChip이 pp일 때 숫자 글자를 이 틀에 넣음). 요구 NFR8.251의 키 이름도 이 이름으로 맞췄다(처음 적은 `ppUnit`은 기능 설계에서 틀 방식 `ppValue`로 확정).
- 지우는 키: `u8.trend.prefixWeek`·`prefixDays`·`new`·`same`·`count`·`decisions` 중 코드 생성 후 참조 0인 것 — 키 검사 시험(남은 참조 0, ko·en 쌍 일치)으로 확인.

## 7. 커버리지 (NFR9.251)

- PATH_TARGETS 신설 4곳(95% 기준, 소유 `u25-report-chips`, 실측 100% 기록): 서버 `src/server/u8-reports-analytics/value-metrics/hero-delta.ts`·`value-metrics/good-direction.ts`, 화면 `src/web/u8-reports-analytics/hero-chips.ts`·`trend-view.ts`(이름은 `logical-components.md` 1절). 43 → 47곳.
- 소유 경로를 고치는 코드의 시험은 소유 단위 폴더에(위 5절 표 + 서버 `metrics.ts`·`weeks.ts`·`trend.ts`·`activity.ts`는 고치지 않음 — 고치게 되면 u12·u13 폴더에).
- vitest include: server 프로젝트 `tests/u25-report-chips/server/**/*.test.ts`·`tests/u25-report-chips/web/**/*.test.ts`(단 `server/perf/**`는 server에서 빼고), perf 프로젝트 `tests/u25-report-chips/server/perf/**/*.test.ts`, web 프로젝트 `tests/u25-report-chips/web/**/*.test.tsx`(U23·U24 선례).

## 8. 묶음·경계 (NFR10.251·NFR11.251)

- 묶음: `performance-design.md` 4절 — 진입 몫 +1,200B, `report-charts` 경로 한도 10,905B, 넘으면 멈춤 조건.
- ESLint: web-u8은 지금 규칙 그대로(u10 화면 가져오기 금지 — 이 단위는 필요 없음), server-u8은 u10 서버를 가져오지 않음. 새 경계 규칙 없음 — 기존 규칙이 지킨다. 새 색 참조 시험: web-u8·visual-kit 변경분에 `--atlas-` 외 색 값이 없음(기존 색 참조 검사 시험이 덮는지 코드 생성이 확인, 덮지 않으면 단위 시험 한 개).

## Assumptions & Open Questions

- 없음.
