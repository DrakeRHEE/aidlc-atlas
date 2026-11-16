# 기술 선택과 그 밖의 비기능 요구 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/functional-design/{functional-spec,rules,frontend-components}.md`(고친 판), `inception/requirements-analysis/requirements.md`(NFR4·NFR5·NFR6·NFR7·NFR9·NFR11·NFR12), 코드 지식 베이스 `technology-stack.md`, `vitest.config.ts`(PATH_TARGETS 71, `heat-model.ts`·`donut-slices.ts`는 U13 소유, perf 9파일), `eslint.config.js`(경계 메시지 52), U38 `TableViewToggle`, U40 `MetricCard numberSize`, CI 시간(U40 푸시 실행 43814210392: verify Node 22·24 약 11분 40초·11분 55초 통과, e2e Node 22 18분 50초·Node 24 19분 49초 실패 — U40 CI 수정 실행 43819534899로 판정을 다시 잼).

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 내보내기 하나 | Cloudscape `ButtonDropdown`(이미 진입에 있음, U2 `TopBar`) | SG-35, 새 의존 없음 |
| 머리 자리 | React 문맥 + `createPortal`(react-dom) | 상태를 옮기지 않음(BR411.1) |
| 숫자 단계 | U40 `MetricCard numberSize` | 2.2 표 |
| 다섯 열 배치 | Cloudscape `ColumnLayout minColumnWidth` | 4열 넘는 배치를 받는 공식 방법 |
| 표로 보기 | U38 `TableViewToggle` | SG-36, 목업 0.3 |
| 나란히 배치 | Cloudscape `Grid`(s 경계) | U39와 같은 경계 |
| 히트맵 색 | 두 토큰 파일의 새 의미 색 | U37 규칙 |
| 점 글자 색 | 고정 색 둘(흰색·짙은 색)을 토큰으로 두고, 레인·모드별 선택 표는 `decision-graph` 청크 코드에 둠 | 진입 바이트를 줄임(요청자 Q1 A 몫 안) |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR4.411 | 새 문구는 모두 ko·en 쌍이고, 그 단위의 접두사(`u8.`, `u5.`)를 따른다. 지우는 문구(히트맵·일별 선의 "표 닫기", 지운 내보내기 묶음 이름표)는 다른 곳에서 쓰지 않으면 두 언어에서 함께 지운다. | 문구 쌍 시험(각 단위의 기존 쌍 시험에 더함) |
| NFR5.411 | 숫자의 값·뜻·계산과 API 응답 모양은 바뀌지 않는다. 보고 카드 값, 변화 칩, 히트맵 칸 건수, 비용 합계·몫·순위 금액, 도넛 비중(센트 계산)이 그대로다. 도넛의 이름 있는 조각 수만 6이 된다(BR414.2). 내보내기 파일 이름·형식·쪽 규칙·CSV·Markdown 내용이 그대로다. 기존 시험의 기대값이 바뀌면 이유를 적고 단언 수를 유지한다. 대상은 functional-spec.md 5절 표다. | 코드 요약의 전/후 표(파일별 `expect(` 수) |
| NFR6.411 | 실패에 안전하다. 비용 청크가 불러오는 중이거나 실패해도 컨테이너 셋과 표 보기는 쓸 수 있다(BR414.1 상태 표). 히트맵 실패·빈 상태에서는 표 토글을 그리지 않는다. 요약 실패에서는 드롭다운이 비활성이다. 포털 자리가 없으면 드롭다운을 그 자리에 그린다. 비중 계산은 합계 0·없음·음수에서 "—"다. | 화면 시험(각 실패 주입) |
| NFR9.411 | 줄 커버리지 80%, 경로 목표 95%다. 순위 비중 계산은 새 순수 파일 `src/web/u5-cost/ranking-share.ts`에 두고 이 단위가 소유한다(PATH_TARGETS 71 → 72). U13 소유 경로 `heat-model.ts`(단계·범위)와 `donut-slices.ts`(조각 6)는 U13 시험 안에서 단언을 옮기고 더해, U13 단독 실행에서 95% 이상을 지킨다. U5 `format.ts`의 `shareName` 갈래는 U5 시험에 더한다. 고치는 공유 경로는 소유 단위 실행에서 기존 목표를 지킨다. | `npx vitest run --coverage tests/u41-screens-reports-cost`, `npx vitest run --coverage tests/u13-cost-report-charts`, 소유 단위 한정 실행 |
| NFR9.412 | 시험의 양과 종류는 Standard다. 새 e2e는 한 명세 안에서 한다. 불러오기 약 7회(보고 1440, 보고 900, 비용 1440, 비용 900, 비용 표 보기, 비용 `unpriced-only`, 다른 보고 탭)와 axe 10회(5묶음 × 두 테마)다. 어림은 실측 선례로 한다. U40 명세는 불러오기 8회와 axe 11회로 로컬 항목별 합 13.1초였다. 그래서 U41은 로컬 약 12초이고, CI/로컬 비 2.73(U39·U40)을 곱하면 CI 약 33초다. 이 단위의 새 시험이 CI의 두 작업(verify, e2e) 가운데 어느 쪽도 1분 넘게 늘리지 않는다. 판정은 푸시 뒤 CI의 새 시험 시간 합이다(U40과 같은 규칙, `workers: 1`). 푸시 전에는 로컬 합 × 2.73이 60초(로컬 약 22초)를 넘으면 겹치는 확인을 화면 시험으로 옮겨 줄인다. | `npm run verify`, CI 시간(코드 요약 어림 → 푸시 뒤 실측) |
| NFR9.413 | 비중 표를 기다리던 기존 e2e와 시연 장면 5는 모델별 비중 컨테이너(`u5-share-model-card`)를 기다린다(BR416.2). 기다림은 보이는 요소를 찾는 Playwright 자동 기다림과 `findBy*`로 하고, 고정 시간 기다림이나 시간 한도 올리기를 쓰지 않는다. 어느 파일도 단언 수를 줄이지 않는다. | 기존 시험 녹색, 코드 요약 이동표 |
| NFR9.414 | 글자 폭에 달린 e2e(순위 막대 열 60%, 비중 표 막대 열, 900px 가로 스크롤 없음)의 재는 법을 정한다. 분모는 표의 스크롤 감싸개(Cloudscape Table의 가로 스크롤 요소)의 `clientWidth`다. 분자는 막대 열 머리 칸의 `getBoundingClientRect().width`다. 가로 스크롤 없음은 그 감싸개의 `scrollWidth - clientWidth ≤ 1`이다. 판정은 비율 ≥ 0.6이고, 반올림 오차로 1px까지 허용한다. 글꼴 차이에 대한 여유는 판정선을 높이지 않고 내용으로 확인한다. 1440·900px에서 가장 긴 이름을 넣은 가짜 응답(인텐트 이름 60자, 맥락 40자, 금액 "$12,345.67 · 일부 가격 모름", 모델 이름 40자)으로도 같은 판정을 통과해야 한다. 다른 열이 줄바꿈하기 때문이다. 화면 시험은 줄바꿈 속성(`wrapLines`)과 열 `width` 값만 본다(jsdom은 폭을 재지 못함). 푸시 뒤 CI가 실패하면 기준을 낮추지 않고 열 내용·줄바꿈을 고친다. | e2e(로컬 → CI, 보통 이름과 긴 이름 두 경우) |
| NFR11.411 | 경계 그대로다. U5는 U8·U4를 가져오지 않는다. U8은 U5를 가져오지 않는다. U4 그래프는 app-shell 토큰만 쓴다. 새 ESLint 경계 메시지는 없다(52 그대로). | 린트, 기존 경계 시험 |
| NFR12.411 | 이 단위는 측정과 기록을 코드 요약에 남긴다. 측정은 진입 전/후(Node 22·24), `report-charts`·`cost-charts`·`decision-graph` 청크 바이트, 히트맵 단계 색의 대비 표(두 모드), 점 글자 아홉 색의 대비 표, 1440·900px 막대 열 비율이다. 기록은 기대값 이동표다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR10(비용 통제): 바깥 호출이 없다.
- 서버 쪽 NFR1·NFR6(서버 시간·서버 신뢰성): 서버를 바꾸지 않는다.
