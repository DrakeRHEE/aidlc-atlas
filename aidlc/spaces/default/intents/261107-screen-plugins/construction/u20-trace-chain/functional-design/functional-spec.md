# 기능 명세 — U20 추적 사슬 트리

> 입력: 이 단계의 `rules.md`(BR123~BR124), `entities.md`(TraceState), `inception/user-stories/stories.md`(US7.1~US7.3), `inception/refined-mockups/mockups.md`(8절), `inception/requirements-analysis/requirements.md`(FR7), `inception/contract-design/contract-summary.md`(C38), `inception/domain-design/components.md`(TraceIndex·TraceScreens), `inception/units-generation/unit-of-work.md`(U20).
>
> 맡는 스토리: **US7.1~US7.3**. 서버는 판정 값 하나(선택 필드)만 더하고, 화면은 `/trace` 목록을 마스터-디테일로 바꾼다.

## 1. 서버 흐름 (BR123)

```
TraceIndex(기존) ── 완료 플래그 + 단계별 추적 파일 목록 ──▶ traceState(순수 함수, trace-state.ts)
                                                            │
       GET /trace/intents  ──▶ TraceListRow + traceState? ◀─┘
       GET /intents/:key/trace ──▶ TraceView + traceState?
```

1. 판정표(BR123.1, C38): `none` = 추적 파일 전무 / `not-yet` = 완료 아님 ∧ 어느 단위에도 `code-generation/traceability.json` 없음 / `traced` = 나머지.
2. 응답은 선택 필드 추가뿐(BR123.2). 끊김 수·게이지는 지금처럼 그대로 실린다(숨김은 화면 몫). `TRACE_*_REQUIRED_FIELDS` 불변.
3. `chain/**`은 한 줄도 바꾸지 않는다(BR123.3).

## 2. 화면 흐름 (/trace, BR124)

```
추적
┌ 인텐트 표(지금 그대로) ─────────────────────────┐
│ ▸ 주문 내역 내보내기   컨텍스트  3/4  11/12  12/14 │ ← 줄 선택
│ ▾ 체크아웃 재설계      …                        │
│   ┌ 펼침 영역 ──────────────────────────────┐   │
│   │ ◠ 상위 FR 3/4  ◠ 하위 FR 11/12  ◠ NFR 12/14 │ ← TraceGauge 3개(BR124.3)
│   │ ▾ FR1 …  ● 이어짐                        │   │
│   │    ▾ US1.1 → U1 → 코드 → 시험 판정        │ ← TraceTree 재사용(BR124.1)
│   └──────────────────────────────────────────┘   │
└──────────────────────────────────────────────────┘
```

- **줄 선택(검토 M3 반영)**: 줄마다 토글(첫 칸, `aria-expanded`)이 있고 줄 클릭은 **펼침·접힘**이다(지금의 "줄 클릭 → 추적 탭 이동"은 사라지고, 이동은 인텐트 링크와 펼침 영역의 "전체 상세 보기(추적 탭)" 링크로 남는다 — AC1.4.2 단언은 링크로 이동만 옮김, 같은 목적지·단언 수 유지). Enter·Space로 토글. 한 번에 하나(재선택 접힘, 다른 줄 교체). 선택 상태는 화면 상태뿐.
- **펼침 영역**: Cloudscape Table에는 전폭 줄 상세가 없으므로 표 **바로 아래의 라벨 있는 영역**으로 그린다(선택 줄 표시 + `aria-controls`, axe 검사 대상). 내용: 게이지 3개(같은 값·같은 부품) + "전체 상세 보기" 링크 + 사슬 트리(그 intentKey의 C15 roots + C16 지연 노드, 기존 TraceTree — 키보드 그대로, BR124.2; 펼침마다 C15 1회).
- **상태별 표시(BR124.4)**:

**표면별 표시(검토 M4 — `not-yet`일 때 보이는 것/숨는 것의 단일 표):**

| 표면 | traced | not-yet | none |
|---|---|---|---|
| 목록 비율 열(상위 FR·하위 FR·NFR) | 비율 값 | "아직 추적 전" 글자 | 지금의 빈 표기 |
| 목록 끊김 열 | "끊김 n" | 비움 | 지금 그대로 |
| 펼침 영역 게이지 자리 | 게이지 3개 | "아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다" | — (빈 상태) |
| 펼침 영역 끊김 수 | 보임 | 숨김 | — |
| 트리(펼침·TraceTab) | 노드 그대로 | **노드 그대로**(노드 상태는 수가 아님 — 값 불변) | — |
| TraceTab 게이지·배지 | 지금 그대로 | 게이지 자리 문구, 배지 줄의 끊김 배지 제거 | 지금 그대로 |
| TraceSummaryLine 값 줄 | 지금 그대로 | 대기 문구(끊김 항 없는 summaryText 변형), 링크 유지 | 지금 그대로 |

서버 값·계산은 어느 상태에서도 바뀌지 않는다 — 표시만 상태를 따른다.

- **다른 두 자리(BR124.5)**: 인텐트 요약의 TraceSummaryLine과 상세 TraceTab도 `not-yet`이면 같은 문구 + 끊김 숨김. 다른 상태는 지금 그대로. 문구 ko·en.

## 3. 오류와 경계 상황

| 상황 | 결과 |
|---|---|
| 목록 요청 실패 | 지금 오류 알림 + 다시 시도(불변) |
| 펼침의 트리 노드 요청 실패 | 지금 TraceTree의 노드 오류 처리 그대로 |
| 완료 인텐트 + 끊김 | "끊김 n" 그대로(AC7.3.2) |
| 진행 중 + 코드 생성 추적 파일 1개 이상 | 지금 판정 그대로(AC7.3.3) |

## 4. 바뀌는 시험 (team.md — 값·위치만, 단언 수 유지, 이유는 코드 요약에)

| 시험 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/u9-traceability/server/routes.test.ts` 67행·126행 | `Object.keys(...)`가 필수 필드 목록과 **정확히 일치** | 필수 필드 전부·순서 유지 단언 + 선택 필드 `traceState` 허용으로 값만 교체(확인 내용 유지, 검토 M2 — 서버는 항상 채움) |
| `tests/u9-traceability/web/trace-list*.test.tsx` 92행(AC1.4.2) | 줄 클릭 → 추적 탭 이동 | 같은 목적지로 **링크 클릭** 이동 단언으로 교체(줄 클릭은 펼침, 검토 M3; 단언 수 유지) |
| 같은 파일의 표 단언 | 평평한 표 | 표 단언 유지 + 줄 선택·펼침은 U20 시험에서. 지난 목록 시험이 확인하던 내용 유지(unit-of-work 제약) |
| `tests/u9-traceability/web/trace-tab*.test.*`, `summary-line` 시험 | 게이지·배지·요약 줄 | `not-yet` 분기 추가에 따른 값·문구 변화만(표면 표 기준), 단언 수 유지 |
| `tests/e2e/u9-traceability/*.spec.ts` | 목록·탭 흐름 | 흐름 단언 유지, 줄 클릭 이동은 링크 이동으로(값만) |
| 샘플 모드 값 시험(목록·데모) | 샘플 목록 표시 | **샘플 `261020-refund-automation`이 `not-yet`이 되어 그 줄 표시가 바뀐다**(비율 열 → 문구). 기대값만 갱신, 이유는 코드 요약에 |

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 4·Minor 6) 반영: 판정 입력의 배관·경로 기준·경계(BR123.1, M1), 응답 필드 항상 채움 + 시험 이동 행(BR123.2·4절, M2), 줄 클릭=펼침·이동은 링크(2절·4절, M3), `not-yet` 표면별 표시 단일 표(2절, M4), 평가 순서 명시, 샘플 `not-yet` 사례 확인(아래).
- 샘플에는 `not-yet` 사례가 이미 있다(`261020-refund-automation` — in-flight, 코드 생성 추적 파일 없음; 검토 확인). 샘플 데이터는 바꾸지 않고, 샘플에 없는 조합만 시험 fixture로 확인한다(NFR4).
