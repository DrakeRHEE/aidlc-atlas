**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T05:14:01Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/frontend-components.md > API 연동 · Assumptions & Open Questions (+ rules.md > BR226.2·BR228.2) | "자세한 숫자" 규모 행(BR226.2)은 web-u3의 `DetailedNumbers.tsx` 안에 그려지는데, 그 값을 리드·보증·절감과 "대시보드 수준 훅 1회 요청"으로 공유한다고 적었다. 그러나 BR228.2에 따라 web-u3는 u10을 가져올 수 없다. 기존 `src/web/u3-hierarchy-people/use-request.ts`는 부품마다 따로 상태를 가지고 같은 키의 중복 요청을 합치지 않는다. 자리 컨텍스트(`SlotProps.context`)도 `Record<string,string>`이라 응답 객체를 넘길 수 없다. 그러니 이대로면 u3가 `/value/insights`를 따로 불러 대시보드 요청이 2회가 되거나(문서가 못 박은 "화면당 insights 1회" 상한 위반), 새 자리가 필요해진다. 이 문서는 바로 그 결정을 코드 계획으로 넘겼다. | 규모 행 값이 web-u3에 닿는 길을 하나로 정한다. 예: (a) web-u3 `DetailedNumbers`에 u10이 채우는 자리를 두고 그 자리를 u10의 공유 요청이 채운다(C42에는 규모 행 자리가 없으니 계약 쪽 정리도 함께), 또는 (b) web-u3가 조직 범위 요청을 하나만 갖고 u10 부품이 그것을 읽는다(방향은 u10→u3라 허용). 고른 길에서 상한 1회가 어떻게 지켜지는지, 히어로(U25)가 같은 응답을 쓰면 상한을 어디까지로 보는지 한 줄 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/rules.md > BR221.2 (+ functional-spec.md > W2.2) | partial-trace일 때 문구는 "결정 N건 · 추적률 p%"인데, 실제 `src/shared/contracts/value-insights.ts`의 `LeadFragment`(key `decisions`)에는 `raw`(결정 건수)와 `note`만 있고 추적률 p가 없다. p를 어디서 가져오는지 적혀 있지 않아 개발자가 짐작해야 한다. 화면에서 계산하면 BR227.1("화면은 계산하지 않음")도 어기게 된다. full-trace 문구("전부 추적 가능")와 cost-caveat의 "기존 단서 표기"도 실제 어느 문구인지 정해져 있지 않다. | p의 원천을 못 박는다. 예: 같은 응답의 `assurance.items`에서 key가 `decision-trace`인 항목의 `pct`(조직 범위 최근 8주라 `ASSURANCE_ORG_PERIODS`와 같은 창)를 쓰고, 반올림 규칙과 그 항목이 available=false일 때의 처리를 함께 적는다. 계약에서 해결해야 하면 C40 쪽 정리를 기록한다. full-trace·cost-caveat 문구는 ko·en 실제 문구나 재사용할 기존 메시지 키를 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/frontend-components.md > 자리·주인 변경 (C42) > registry.ts 행 | C42는 등록 항목 하나의 모양을 `{slotId, order, render(ctx: SlotContext)}`로 정했다. 설계는 리드(block)와 지렛대 줄(line)은 기존 `slots`(자리 id별 부품 하나, `SlotProps.context` Record)로, card-list만 새 `{order, component}` 목록으로 나눈다. 실행할 수는 있지만 "C42 그대로"라는 표현과 모양이 다르고, `SlotContext.intentKey`를 `context.intentKey`로 대응시키는 것, block 자리의 "하나만"을 어떻게 지키는지(지금 `useSlot`은 처음 찾은 것을 조용히 고른다)가 적혀 있지 않다. | C42 항목 모양을 기존 `SlotComponent`/`SlotProps`에 어떻게 대응시키는지 한 표로 적는다. block 자리에 등록이 둘 이상일 때의 처리(등록 수집 때 오류 또는 첫 등록 사용)와 card-list에서 order가 같을 때 정렬 규칙도 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/frontend-components.md > 자리·주인 변경 (C42) > slots.tsx 행 | `SLOT_OWNERS`에 넣을 자리로 `dashboard.lead`·`dashboard.right-column`만 적었다. 그런데 `SummaryTab.tsx`가 그릴 `intent-summary.extra-line`도 `NumberSlot`의 `id: SlotId`(= `SLOT_OWNERS`의 키) 타입을 통과해야 하므로 여기에 들어가야 한다. 거꾸로 card-list 자리는 `slots` 맵이 아니라 새 목록으로 채워지는데, `useSlot`·`useFilledSlots`가 보는 `SLOT_OWNERS`에 넣을지는 정해져 있지 않다. | `SLOT_OWNERS`에 `intent-summary.extra-line`(u10)을 더한다고 적는다. card-list 자리 id를 같은 표에 둘지, 따로 둘지와 목록 렌더 도우미의 이름·위치를 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/functional-spec.md > W1 데이터 흐름 (+ rules.md > BR227.1) | "기존 use-request 패턴 재사용"과 "요청 실패·409는 그 부품 안의 오류 문구"가 서로 맞지 않는다. 기존 `useRequest`는 404만 `notFound`로 남기고 나머지 실패(409 포함)는 `reportError`로 앱 틀의 알림(Flashbar)에 올린다. BR227.1은 "409는 기존 오류 표시 패턴"이라고도 적어 두 표현이 섞여 있다. | 이 단위의 훅에서 404·409·기타 실패가 각각 부품 안 문구, 알림, 블록 생략 중 어디로 가는지 표로 못 박는다. 기존 `useRequest`를 그대로 쓰지 않는다면 새 훅이 어디서 갈라지는지도 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/rules.md > BR225.2 (+ functional-spec.md > 경계·비범위) | "Cloudscape maxContentWidth 1440"은 `AppLayout`의 속성인데, `src/web/app-shell/ShellLayout.tsx`의 `ShellLayoutProps`에는 그런 속성이 없다. 이 레이아웃은 모든 화면이 함께 쓴다. 그런데 변경 반경에는 app-shell 중 registry만 적혀 있다. 대시보드에만 쓸지, 어떤 파일을 바꾸는지가 빠져 있다. | `ShellLayout`에 선택 속성(예: 최대 폭)을 더해 대시보드만 넘기는지, 대시보드 안 감싸개로 처리하는지 정한다. 고른 쪽을 변경 반경 표에 넣는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/rules.md > BR225.1 | "컴팩트 조직 목록"이 무엇을 바꾸는 것인지 정의가 없다. 기존 `OrgTable`은 container 표에 3열(이름·프로젝트·인텐트)이고, 목업 1절에는 "조직 (컴팩트 목록, 2행)"이라고만 적혀 있다. 열을 줄이거나 표 모양(variant)을 바꾸면 FR7.4 "재구성 없이 이동만"과 부딪치고, 그대로 옮기면 "컴팩트"가 빈말이 된다. | 조직 목록을 그대로 옮기는지, 바꾼다면 무엇을(표 모양·열·행 수) 바꾸는지 적는다. "2행"이 실제 모드의 조직 2개를 뜻하는지, 행 수를 줄이는 것인지도 밝힌다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/rules.md > BR221.1·BR226.1 | 표시 자릿수가 정해져 있지 않다. 계약은 "화면이 자릿수를 정한다"(LeverageFacts의 BR211.2)고 넘겼는데, 리드의 개입률 %(목업 27.7% — 히어로와 같은 표기여야 함), 지렛대 줄의 사람·전체 시간(1.4h)과 배수(×4.1)의 소수 자릿수·반올림이 없다. 인텐트 범위의 규모가 일부만 있을 때(완료 단위는 있고 FR·NFR이 없을 때) 조각별 생략인지 통째 생략인지도 애매하다. | 각 수치의 자릿수와 반올림(예: % 소수 1자리 half-up, 배수 소수 1자리)을 규칙에 적는다. 규모 조각은 필드별로 생략하는지 정한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/frontend-components.md > 부품 계층 > messages.ts (+ rules.md > BR223.2) | 새 단위의 메시지 키 접두사 `u10.`은 앱 틀이 이미 `u10.visual.*`(VisualKit, `app-shell/visual/messages.ts`)로 쓰고 있다. `collectRegistrations`는 등록끼리만 겹침을 검사하고 앱 틀 키와는 비교하지 않는다. 또 서버가 주는 근거 항목의 `labelKey`(예: `savings.scope.cumulative`)는 단위 접두사가 없어 등록 메시지 키로 바로 쓸 수 없다. 대응 규칙과 모르는 labelKey가 왔을 때의 처리가 없다. | u10 단위 키는 하위 접두사(예: `u10.value.`)만 쓰고 `u10.visual.`은 쓰지 않는다고 적는다. 서버 labelKey를 메시지 키로 바꾸는 규칙과 모르는 키의 처리(조용히 생략이나 대체 문구)를 BR223.2에 더한다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/functional-spec.md > 상류 AC 갱신 (FD 확정의 귀결) | AC7.2.1은 "최대 폭 값(1280? 1440?) 확정 뒤 이 기준을 그 값으로 갱신"이라고 FD에 넘겨졌다. BR225.2가 1440으로 정했는데 갱신 목록에 AC7.2.1이 없다. 규모 행을 더하면 `DetailedNumbers` 머리글의 `{count}`(지금은 카드 수)가 바뀌는지도 적혀 있지 않아, 기존 시험의 기대값이 달라질 수 있다. | 갱신 목록에 "AC7.2.1: 최대 폭 1440px"을 더한다. 규모 행이 머리글 개수에 들어가는지 정하고, BR228.1의 시험 이전 대상에 그 점을 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 스테이지 정의의 검증 도구 | 실행하지 않음 | 이번 자문 검토의 전달 내용에 실행할 검증 명령이 없었다. 대신 코드 대조로 확인했다 — `registry.ts`·`slots.tsx`·`Dashboard.tsx`·`DetailedNumbers.tsx`·`SummaryTab.tsx`·`ShellLayout.tsx`·`use-request.ts`·`value-insights.ts`를 읽었다. |
| 경로 대조(`/decisions`·`/trace`·`/settings`) | PASS | `u4-decisions-time/paths.ts`의 `DECISIONS_PATH`, `u9-traceability/register.ts`의 `TRACE_PATH`, `u2-ingestion/register.ts`의 `/settings`가 있어 BR222.3·BR224.2의 링크 목적지가 실제로 있다. |
| 계약 상수 대조(C40/U23) | PASS (1건 빈칸) | `ASSURANCE_KEYS` 네 개·`ASSURANCE_ORG_PERIODS`(① recent-8-weeks, ②③④ cumulative)·`SAVINGS_STATES` 네 개·`SAVINGS_SCOPE_LABEL_KEYS`(raw 0, 마지막 항목)·`BASELINE_CURRENCIES`(USD·KRW)·`LEAD_FRAGMENT_NOTES`가 설계와 맞는다. 리드 조각에 추적률 값이 없다는 점만 Major 2건 중 하나로 올렸다. |

### Summary

계약 상수·상태 분기·경로·히어로를 U25에 남긴 분담, FD 확정 6건(전 조각 공백 생략, non-positive는 안내+근거 유지, 8주 고정, 절감 위치, AC2.1.1 라벨, AC1.3.1)은 상류와 U23 구현에 비춰 타당하다. 승인 전에 따져볼 점은 두 가지다. 하나는 web-u3의 "자세한 숫자" 규모 행이 ADR-002 경계를 넘지 않으면서 "insights 1회" 상한 안에서 값을 받는 길이 정해지지 않은 것이고, 다른 하나는 partial-trace 문구의 추적률 p를 어디서 가져오는지가 빠진 것이다. 나머지는 자리 모양 대응, 오류 경로, 최대 폭 반영 파일, 자릿수처럼 코드 계획 전에 한 줄씩 못 박으면 되는 Minor다.

**Verdict:** READY
