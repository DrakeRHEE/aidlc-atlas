# 성능·묶음 요구 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/functional-design/functional-spec.md`(8절 진입 묶음, 2~6절 규칙), `frontend-components.md`(5절 엷은 판 hex 두 블록), `inception/requirements-analysis/requirements.md`(NFR1, NFR8), 코드 지식 베이스 `technology-stack.md`, 확정 팀 관행(Testing Posture — 진입 몫은 CI 숫자, 로컬 Node 26 + 약 600B, 여유 1,000B 미만이면 Node 22로 다시 잼), U32 뒤 실측(Node 22 진입 702,031B, 한도 709,610B, 여유 7,579B), `src/web/app-shell/visual/{colors.ts,index.ts}`(theme-values.ts는 시험만 가져옴).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.381 | 기존 화면 시간 한도가 그대로다. 대시보드 첫 표시 3초, 화면 이동 1초, perf 프로젝트 7파일이다. 이 단위는 부품 모양을 바꾸고 측정 훅·크기 관찰자·resize 리스너를 더하지 않는다. 카드 높이 고정, 스파크라인 두 겹, 숫자 칸 정렬은 모두 CSS다. | 기존 perf·e2e 시간 시험이 한도를 바꾸지 않고 녹색. `ResizeObserver`·`resize` 리스너를 새로 쓰지 않음(코드 검토) |
| NFR1.382 | 스파크라인 하나는 SVG 두 개이고 요소 수는 점 8개 + 선 몇 개다. 대시보드 히어로 4장과 보고 카드에서 그리는 시간이 눈에 띄게 늘지 않는다. | 대시보드 e2e의 첫 표시 시험(기존 3초) 녹색 |
| NFR8.381 | 진입 묶음은 CI(Node 22·24) 숫자로 709,610B 이하다. **이 단위의 진입 몫 목표는 +2,500B 이하다.** 진입에 드는 것은 다음과 같다. 새 부품 다섯(`PageHeader`·`TintedBadge`·`GaugeCell`·`TableViewToggle`·표 도우미), 바뀐 공용 부품, 새 문구 약 15쌍(화면 설명 8쌍 포함), `semantic-colors.css`의 엷은 판 변수다. 엷은 판 변수는 의미 약 22개 × 두 모드이고, 글자 색이 기존 변수와 같은 의미는 새 변수를 두지 않는다. 지금 여유는 7,579B다. 뒤 단위(U33~U36 브리핑, U39~U46 화면)가 쓸 몫을 남기려고 목표를 둔다. 목표는 목표일 뿐이고, 한도는 709,610B 하나다. | 고치기 전과 후에 `npm run build`, `node scripts/check-bundle.mjs`, `npx -y node@22 scripts/check-bundle.mjs`. 전/후 바이트와 여유를 코드 요약에 적는다 |
| NFR8.382 | 어림(gzip): 엷은 판 변수 약 44선언 × 두 블록 약 700B, 새 부품 다섯과 바뀐 공용 부품 약 900B, 새 문구 약 15쌍(설명 8쌍이 대부분) 약 800B, 합 약 2,400B다. 진입이 +2,500B를 넘으면 한도를 바꾸지 않고 이 순서로 줄인다. (1) 엷은 판 변수 가운데 화면에서 쓰지 않는 의미의 것을 지운다(쓰는 의미만 선언). (2) 같은 hex가 두 모드에서 같으면 다크 덮어쓰기를 지운다. (1)(2) 뒤에 +2,500B 초과 ~ +3,500B 이하면 진행하고, 이유(어느 항목이 컸는지)를 코드 요약에 적는다. +3,500B를 넘으면 멈추고 잰 숫자를 가지고 요청자에게 묻는다. 문구와 부품 코드는 줄이는 대상이 아니다(AC6.1.1). | 같은 측정(Node 22) |
| NFR8.383 | **진입에 들어가는 것은 엷은 판의 CSS 변수(`semantic-colors.css`)뿐이다.** 판 hex 표(시험이 쓰는 `[변수, 라이트 hex, 다크 hex]` 목록)는 `theme-values.ts`에 둔다. 이 파일은 시험만 가져오고, 기존 표지 `colorChartsPaletteCategorical`이 `ENTRY_FORBIDDEN_TEXTS`에 있어 진입에 들어가면 검사가 잡는다(검토 Major). 새 표 파일은 만들지 않는다. | check-bundle "entry texts … 2 forbidden texts, 0 found", 진입 코드가 `theme-values.ts`를 가져오지 않음 |
| NFR8.384 | 지연 청크 경로 한도는 그대로다. 델타 칩 청크(`delta-chip`, 4,096B)는 크게 규칙과 Popover 줄이 더해져도 한도 안이다. 지금 912B다. 다른 청크(value-insights 30,720B, empty-states 4,096B, anomalies 16,384B 등)도 한도 안이다. | check-bundle 청크 경로 줄 |

## 메모

- 측정은 Node 22로 한다. 로컬 Node 26 숫자에 약 600B를 더한 값은 근삿값이고, 판정은 CI 숫자로 한다(팀 관행).
- 화면 설명 8쌍은 첫 화면에 바로 보이는 글자라 지연 청크로 뺄 수 없다. 그래서 진입 몫의 상당 부분이 문구다. 줄이는 순서에 문구는 넣지 않았다(AC6.1.1).
