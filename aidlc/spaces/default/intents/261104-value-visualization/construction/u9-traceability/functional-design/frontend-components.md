# 화면 부품 — U9 요구사항 추적

> 입력: `functional-spec.md`, `rules.md`(BR93.1~BR93.4), `inception/refined-mockups/{mockups.md 2.5·3절, interaction-spec.md TraceGauge·TraceTree, design-system-mapping.md 2절, accessibility-checklist.md}`, `inception/contract-design/contract-summary.md`(C15~C17, C25~C27), 지금 코드 `src/web/u3-hierarchy-people/slots.tsx`(`intent.detail.trace`·`intent.detail.traceSummary` 소유자 u9-traceability), `src/web/u4-decisions-time/{IntentDetailPage.tsx, DetailTabs.tsx}`(trace 탭은 자리가 채워질 때만), `src/web/app-shell/visual/`(TraceGauge, StatusBadge, colors).

## 1. 부품 계층

```
(U11 IntentDetailPage ?tab=trace)
└─ NumberSlot intent.detail.trace ──► TraceTab (새, src/web/u9-traceability/)
   ├─ TraceGauges: TraceGauge × 3 (U10)
   ├─ TraceBadgeRow: StatusBadge × n (U10)
   ├─ ReadIssueBox (Alert warning + ExpandableSection) — 문제 1 이상
   ├─ TraceTree (role=tree, roving)
   │   └─ TraceTreeItem (role=treeitem, aria-level·aria-expanded·aria-setsize·aria-posinset)
   │       └─ MoreButton ([더 보기])
   └─ NoTrace ("추적 정보 없음")

(U11 요약 탭)
└─ NumberSlot intent.detail.traceSummary ──► TraceSummaryLine (새)

/trace (메뉴 "추적")
└─ TraceListPage (새) — Table + Pagination(50) + ProgressBar
```

## 2. props와 상태

| 부품 | props | 상태 |
|---|---|---|
| TraceTab | SlotProps `{ intentKey }` | request(loading·ready·error), TreeExpansionState |
| TraceTree | `roots`, `loadChildren(path, offset)` | expandedPaths, children(path → 받은 줄), focusedPath |
| TraceTreeItem | node, level, expanded, focused | 없음 |
| TraceSummaryLine | SlotProps `{ intentKey }` | request |
| TraceListPage | 없음(라우트) | request, page |

- 순수 함수(시험 대상): `statusMeaning(node)`(C15 대응표: verdict·판정 줄은 `verdict.*`, 그 밖 `trace.*`), `visibleRows(roots, expanded, children)`(보이는 줄 목록, 키보드 이동용), `nextFocus(rows, focused, key)`(↑↓→←Home·End), `badgeCounts(gauges, readIssueCount, unknownValueCount)`, `summaryText(gauges)`.

## 3. 상호작용 흐름

| 동작 | 결과 | 포커스 |
|---|---|---|
| Tab으로 트리에 들어옴 | 처음엔 첫 줄, 다시 들어오면 마지막 포커스 줄 | 그 줄 |
| ↑ ↓ | 보이는 줄 이동 | 옮긴 줄 |
| → | 접힌 줄 펼침, 펼친 줄은 첫 자식으로 | 그대로 / 첫 자식 |
| ← | 펼친 줄 접음, 자식이면 부모로 | 그대로 / 부모 |
| Home · End | 첫 줄 · 마지막 보이는 줄 | 그 줄 |
| Enter · Space · 클릭 | 펼침/접음 | 그대로 |
| [더 보기] | 100개 더 | 새로 받은 첫 줄 |
| [모두 접기] | 모두 접음 | 버튼 |
| 목록 줄 누르기·Enter | `/intents/<key>?tab=trace` | 새 화면 |

## 4. 검증·오류

- 응답의 모르는 kind·status는 "알 수 없음" 배지(값 그대로 쓰지 않음, 계약 소유 규칙). 줄 글자·경로·statusDetail은 React 글자로만.
- C15 실패: 탭 안에 오류 + [다시 시도](다른 탭은 그대로). C16 실패: 그 줄 아래만 "불러오지 못함" + [다시 시도]. C17 실패: 목록 화면 오류 + [다시 시도].
- 읽기 문제 상자는 파일 상대 경로와 정해진 이유 문구(`reason` → 문구 키)만 보인다.

## 5. API 연결

| 부품 | 요청 | 계약 |
|---|---|---|
| TraceTab, TraceSummaryLine | `GET /api/v1/intents/:key/trace`(같은 응답을 두 자리가 따로 부름 — 지난 자리 규칙) | C15 |
| TraceTree | `GET /api/v1/intents/:key/trace/nodes?path=&offset=` | C16 |
| TraceListPage | `GET /api/v1/trace/intents` | C17 |

## 6. 이 단위가 바꾸는 다른 단위·공통 파일

| 파일 | 바뀜 |
|---|---|
| `src/server/record-reader/{index.ts, types.ts, trace.ts(새)}` | readIntentTrace, 새 이유 값, UNREADABLE_REASONS |
| `src/server/u9-traceability/`(새) | TraceIndex, 경로, register |
| `src/server/main.ts` | U9 등록(지난 단위처럼 경로 플러그인 하나) |
| `src/shared/contracts/trace.ts`(새), contracts `index.ts` | C15~C17 모양, REQUIRED_FIELDS |
| `src/web/u9-traceability/`(새) | TraceTab, TraceTree, TraceSummaryLine, TraceListPage, messages, register(slots + 라우트 + 메뉴) |
| `src/web/main.tsx`(또는 단위 등록 목록) | U9 화면 등록 |
| `eslint.config.js`, `vitest.config.ts` | 새 폴더 경계, include, 경로 기준 |
| `demo/workspaces/`(세 인텐트) | 지어낸 traceability.json·build-and-test-summary.md |

## 7. 바뀌는 기존 시험 (기대값만, 확인 수 유지)

| 시험 | 바뀜 | 이유 |
|---|---|---|
| U11 탭 시험 중 "trace 자리를 채우는 단위가 없으면 탭 없음" | 이제 U9가 채우므로 시험 앱에서 U9 등록을 빼는 방식으로 같은 조건을 만듦(값만) | 추적 탭이 실제로 생김 |
| 메뉴 항목 수·순서를 세는 시험(있다면) | 메뉴 "추적" 하나 더 | FR1.6 |
| 샘플 데이터 수를 세는 시험(파일 수 등, 있다면) | trace 파일 수만큼 | FR1.8 — 감사 기록·상태 파일·화면 숫자는 그대로 |
| U4 산출물 목록 시험(샘플 세 인텐트의 산출물 수를 세는 것이 있다면) | 새 traceability.json·build-and-test-summary.md가 산출물로 보임 | BR94.1 |

정확한 목록은 코드 생성 계획에서 grep으로 확정한다.
