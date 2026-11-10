# 보안·품질 요구 — u25-report-chips

> 입력: `construction/u25-report-chips/functional-design/{functional-spec,rules,frontend-components}.md`(BR231~235), `inception/requirements-analysis/requirements.md`(NFR2·NFR3·NFR4·NFR5·NFR7·NFR8·NFR9·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C19 확장·C40 Delta·C43·C44·C47), codekb `technology-stack.md`, 기존 시험·설정(`vitest.config.ts` PATH_TARGETS, `scripts/check-bundle.mjs`, `eslint.config.js`, `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.251 | 새 경로·새 쓰기 없음. 두 응답 확장(히어로 `delta`, 보고 `goodDirection`)은 숫자와 닫힌 열거 값뿐이고 사람 이름·기록 원문이 들어갈 자리가 없다(C19 NFR2.22 원칙 유지). 화면의 모든 글자는 React 글자 자식으로만(칩·지렛대 문구·팝오버). 서버 로그에 새 필드 없음 | NFR2 | 기존 보안 시험 녹색 + 응답 필드 단언(숫자·열거만) + 코드 검토 |
| NFR3.251 | axe 위반 **등급 무관 0건**, 라이트·다크: 대시보드(히어로 칩 네 장·기간 줄) 와 보고 요약 탭(칩 여섯 장·비용 단서 팝오버 열림·"직전 자료 없음" 단서 아이콘). 칩 상태 낱말은 늘 접근 가능한 글자(색·기호만으로 뜻을 전하지 않음), 사람 차례 지렛대 문구는 읽기 프로그램용 문장(BR234.2), 히어로 비교 기간은 카드보다 먼저 읽히는 기간 줄(BR234.6), 정보 아이콘은 키보드로 열고 Esc로 닫힘. **상태 생성**: 히어로 칩 상태(up/down/none/new, %p·상대 %)와 보고 결정표의 행은 `page.route` 응답 치환으로 만든다(쓰기 없음 — U24 선례) | NFR3, team.md | e2e axe(라이트·다크, 팝오버 열림 포함) + 키보드 e2e |
| NFR3.252 | **배치 기준(FR5.4·BR235.1)** — 900·1280·1600px, ko·en, **가장 긴 경우**(응답 치환: 히어로 `$123,456` + `▲ +12.3%p`/`▲ +2685%`, 보고 en `▲ +2685% (prior 366 days)` + 단서 아이콘)에서 경계 상자로 잰다. (a) **히어로**: 네 카드 높이가 같고 144px 이하(기준점 132px); 칩의 세로 중심이 숫자 글자(`.atlas-number`) 상자의 위·아래 사이에 있음(같은 줄); 칩 오른쪽 끝 ≤ 카드 안쪽 오른쪽 끝(가로 넘침 0); 숫자 글자 오른쪽 끝 + 간격 ≤ 칩 왼쪽 끝(겹침·잘림 0). **DOM 위치 조건(NFR 검토)**: `valueAside`는 값 Box(`.atlas-number`의 부모) **안에** 그린다 — 값 Box의 다음 형제는 지금처럼 보조 줄이어서 U18 규격 (a)·(c)가 고치지 않고 그대로 통과한다. (b) **보고**: 추이 카드 높이 96~144px(예상 142px), 칩·단서 아이콘이 보조 줄 상자 한 줄 안(세로 중심이 보조 줄 상자 안, 오른쪽 끝 ≤ 카드 안쪽 오른쪽 끝). (c) 1600×1000 보고 요약 탭에서 비용 카드의 변화 표시가 옆 카드와 겹치지 않음(경계 상자 교차 0) | FR5.4, AC5.3.2, BR235.1, U18 NFR1.184, NFR 검토 | e2e 경계 상자 측정(Chromium 실제 빌드, `document.fonts.ready` 뒤) + U18 `dashboard.spec.ts` 규격 시험 무수정 녹색 |
| NFR4.251 | 시험 데이터·응답 치환 값은 전부 지어낸 값(샘플 모드·임시 데이터) — 실제 사내 데이터 없음 | NFR4, project.md Forbidden | 시험 데이터 리뷰 |
| NFR5.251 | 출처 폴더·앱 데이터 폴더에 쓰지 않는다 — 이 단위는 읽기 응답과 화면만 바꾼다 | NFR5 | 코드 검토(쓰기 호출 없음) |
| NFR7.251 | 호환: `HERO_REQUIRED_FIELDS`·`CHART_REQUIRED_FIELDS`·U23의 value-insights 필수 목록 불변, 새 필드는 전부 선택(히어로 `delta?`, `Delta.unit?`, `PeriodDelta.goodDirection?`). 옛 응답(필드 없음)은 칩 없음·중립색·상대 %로 그린다. **계약 요약 정정은 코드 생성보다 앞서 NFR 설계 단계에서 한다(NFR 검토)**: `contract-summary.md`에 C19 확장 행(히어로 `delta?`, 소유 server-u8·작업 U25), C40 `Delta.unit?`, C44 server-u8 행과 "계약 소유 규칙"의 예외 목록 갱신, U23 BR216.1/216.2와 C40 열린 항목 "히어로 델타의 비교 기간"의 정정 메모 — 그래서 코드 생성이 시작될 때 공유 계약과 이 단위의 요구가 같다 | NFR7, BR231.5·232.2·235.4, NFR 검토 | 기존 `*_REQUIRED_FIELDS` 시험 녹색 + 옛 응답 화면 시험 + NFR 설계 산출물에 계약 요약 정정 확인 |
| NFR7.252 | 기존 시험이 확인하던 내용은 새 표기를 확인하는 단언으로 옮기고 **단언 수를 줄이지 않는다**(이유는 코드 요약): U12 히어로(사람 차례 보조 문구·비용 값·기간 줄), U13 보고 추이(변화 줄의 상태 다섯 가지와 단서 — 결정표 행마다), U22 칩 표(unit 없음 행 그대로 + pp 행 추가), U18 카드 규격(a)~(d)는 그대로 통과. 시연 가이드의 대시보드·보고 장면 동작 유지 | NFR7, team.md Testing Posture | 기존 시험 갱신 리뷰 + e2e |
| NFR8.251 | 새 문구 전부 ko·en — web-u8 키는 `u8.` 접두사, visual-kit 키는 `u10.visual.delta.ppValue`(틀 "{value}%p" / "{value} pp" — 기능 설계에서 확정) 한 쌍뿐. 쓰이지 않게 된 기존 키(`u8.trend.prefixWeek`·`prefixDays`·`new`·`same`·`count`·`decisions` 중 남은 사용처가 없는 것)는 지우고 남은 참조 0건을 시험으로 확인 | NFR8, frontend-components 4절 | 단위 시험(ko·en, 키 검사) |
| NFR9.251 | 커버리지 바닥·경로별 기준 불변. **신설 순수 파일**(보고 결정표·기간 라벨·현재 값 텍스트 — 가칭 `trend-view.ts`, 히어로 칩 props·지렛대 문구 — 가칭 `hero-chips.ts`)을 PATH_TARGETS에 기존 형식(95%, 소유 `u25-report-chips`)으로 등재하고 실측 100%를 기록(U24·U27 선례). **이미 등재된 경로를 고치는 경우 소유 단위를 바꾸지 않는다**: 화면 `hero-format.ts`(u12)·`trend-format.ts`(u13)·`MetricCard.tsx`(u18)·`delta-format.ts`(u22)와 **서버 `value-metrics/{metrics,weeks}.ts`(u12)·`value-metrics/{trend,activity}.ts`(u13)**(NFR 검토 — `vitest.config.ts` 57~58행)에 더하는 코드의 시험은 **그 소유 단위의 시험 폴더**에 더해 소유 단위 실행만으로도 95%가 유지되게 한다(U26이 U20 결정표를 넓힌 선례). 서버의 새 판정(히어로 델타 상태·좋은 방향 표)은 가능하면 소유 단위가 있는 파일을 고치지 않는 자리(소유 없는 `value-metrics/index.ts`에서 부르거나, U25 소유의 신설 순수 파일)에 두고, 기존 `weeks.ts`·`metrics.ts`의 창·계산 함수는 고치지 않고 부른다 — 고치게 되면 위 규칙대로. `value-metrics/**`(소유 없음 — 전체 실행 95%)도 유지. 새 시험 폴더 `tests/u25-report-chips/` include 등재(server `*.test.ts`, web `*.test.tsx`) | NFR9, team.md(경로별 기준 소유 규칙) | vitest 전체·소유 단위별 실행 커버리지 |
| NFR10.251 | 새 실행 의존 0. 진입 묶음(gzip) 한도 709,610B 불변 — **이 단위 몫 +1,200B 이하**(직전 707,450B → 708,650B 이하, U24 NFR10.241의 배분). 지연 묶음 `report-charts` 경로 한도 10,905B 불변(지금 7,398B). 몫을 넘으면 한도를 바꾸지 않고 지연 분리 또는 요청자 질문(멈춤 조건) | NFR10, U24 NFR10.241 | `npm run check:bundle` 실측(몫 확인) |
| NFR11.251 | 경계: web-u8은 visual-kit·contracts·app-shell만 가져오고 u10 화면을 가져오지 않는다(Q1 A로 필요 없음), server-u8은 u10 서버를 가져오지 않는다(앞 번호만 규칙). visual-kit은 데이터를 모른다 — `valueAside`는 ReactNode 자리, `delta-format`은 Delta 모양만 읽는다. 새 색 참조 없음(`--atlas-g-delta-*`는 DeltaChip 안에서만) | NFR11, BR235.2·235.3 | ESLint 경계 + 색 참조 시험 + 코드 검토 |

## 위협 고려

- **정보 노출**: 새로 노출되는 값은 이미 보이는 히어로·보고 숫자의 차이뿐 — 같은 집계 범위, 같은 데이터 모드.
- **입력 주입**: 사용자 입력 없음(조회 화면만).
- 인증·인가: 로컬 단일 사용자 — 기존대로 없음(범위 밖).

## Assumptions & Open Questions

- [assumption] U18 카드 규격 시험 (a)는 값 Box의 다음 형제(보조 줄 상자, Box small) 자신의 글꼴·줄 높이를 읽는다(`dashboard.spec.ts` 80~88행). 히어로 칩은 값 Box 안(NFR3.252 DOM 위치 조건), 보고 칩은 보조 줄 상자 안에 들어가므로 두 경우 모두 그 상자 자신의 값은 다른 카드와 같다 — 코드 생성에서 그 시험이 고치지 않고 통과하는지로 확인한다.
