# 작업 단위 의존 DAG — 가치 파생 지표와 화면 다듬기

> 입력: `unit-of-work.md`(U22~U29), `inception/domain-design/components.md`(구성 요소 의존). 이 문서는 **위상만** 적는다 — 어떤 순서로 만들지(경제적 순서·우선순위)는 Delivery Planning이 정한다.

## 의존 구조 (A depends on B = A의 코드·시험이 B의 코드를 필요로 함)

```yaml
units:
  - name: u22-value-kit
    kind: library
    depends_on: []
  - name: u23-value-server
    kind: service
    depends_on: []
  - name: u24-value-dashboard
    kind: ui
    depends_on: [u22-value-kit, u23-value-server]
  - name: u25-report-chips
    kind: ui
    depends_on: [u22-value-kit, u23-value-server]
  - name: u26-trace-before
    kind: service
    depends_on: []
  - name: u27-feed-graph
    kind: ui
    depends_on: []
  - name: u28-visual-polish
    kind: ui
    depends_on: [u22-value-kit]
  - name: u29-test-metrics
    kind: service
    depends_on: [u23-value-server, u24-value-dashboard]
```

<!-- Text fallback: u22(부품)와 u23(서버)는 독립 기반. u24(가치 화면)와 u25(보고 칩)는 둘 다에 의존. u28(색·빈 상태)은 u22에, u29(파싱, Could·생략 가능)는 u23과 u24에 의존. u26(추적 도입 전)과 u27(피드·그래프)는 어느 단위에도 의존하지 않는 독립 단위다. 순환 없음. -->

### 의존 근거

| 간선 | 이유 |
|---|---|
| u24 → u22 | LeadSentence·카드들이 DeltaChip·빈 상태·형식 함수를 그대로 사용 |
| u24 → u23 | 카드·리드 문장·기준선 칸이 U23의 파생 지표·기준선 API를 호출 — API 없이는 시험 불가 |
| u25 → u22 | 보고 6카드·히어로 칩이 DeltaChip 규격 사용 — **겹침 버그 수정(FR5.4)·카드 높이 기준은 u22만으로 시험 가능** |
| u25 → u23 | **히어로 지렛대 값·델타 값 전용** — 이 간선이 없으면 히어로 보조 문구만 시험 불가(검토 R-05) |
| u28 → u22 | 빈 상태 3곳 적용이 U22의 빈 상태 부품 사용 |
| u29 → u23 | 파싱 결과를 U23 집계가 소비해야 화면에 닿음 |
| u29 → u24 | 표시 자리("자세한 숫자" 규모 행·요약 탭 지렛대 줄 끝)가 U24가 만든 자리·부품에 덧붙음 — 이 간선이 없으면 표시부를 시험할 수 없음(검토 R-02) |

u26(판정+추적 줄)과 u27(피드·그래프)는 기존 데이터·기존 부품만 쓰므로 새 단위 코드가 필요 없다.

**u23 ↔ u26 독립의 불변식(검토 R-01)**: 둘 다 server-u9에 닿지만(u23은 연결률을 읽고, u26은 trace-state 판정을 넓힘) 간선은 두지 않는다 — 근거는 FR6.4 불변식이다: u26의 "도입 전" 확장은 **추적 기록이 하나라도 있는 기존 분류를 바꾸지 않으므로**(AC6.3.3 — 변경 전후 표시 동일) U23이 읽는 사슬 연결률의 분모·분자는 u26 전후로 같다. 이 불변식은 양쪽 단위의 시험이 각각 단언한다(u26은 기존 분류 불변, u23은 연결률 값 — Functional Design이 각 단위 계약에 명시). 만약 FD가 정한 판정 규칙이 기존 분류를 바꾸게 되면 그것은 요구 수준 충돌이라 요청자에게 보고하는 경로(스토리 US6 Assumptions)가 이미 있다.

## 통합 지점

| 지점 | 단위들 | 계약 |
|---|---|---|
| 파생 지표·기준선 API | u23 ↔ u24·u25·u29 | 새 경로·응답 모양 — Contract Design이 명시 |
| 자리 계약(대시보드 3자리, 요약 탭 지렛대 줄) | u24 ↔ web-u3·web-u4(기존) | 자리 종류·등록 주체 — Contract Design이 명시(도메인 설계 검토 R-08) |
| DeltaChip props | u22 ↔ u24·u25 | interaction-spec의 prop 모양 |
| `visual-kit colors.ts` | u22 ↔ u28 | u22가 델타 변수 추가, u28이 승격 치환 — 같은 파일을 두 단위가 만진다는 사실만 적는다(순서 선택은 Delivery Planning — 검토 R-07) |
| 의미 색 변수 규칙 | u24·u25·u27 → u28 합격 기준 | **새 화면 색 참조는 전부 `--atlas-g-*` 공용 변수만 쓴다**(검토 R-03) — U28의 "같은 의미 색 변수가 전 화면 하나" 합격 기준이 뒤에 오는 단위의 새 색으로 깨지지 않게, 이 규칙을 u24·u25·u27의 구현 제약으로 둔다(각 단위 Functional Design에 명시) |
| 스냅샷 선택 필드(시험 수·커버리지) | u29 ↔ record-reader·u23 | 선택 필드 + 기존 소비자 불변(R-09) |
| traceState 확장 | u26 ↔ server-u9 네 경로 | 기존 C38 필드의 값 확장 — 기존 값 의미 불변 |

## 병렬 가능성 (의존 없는 집합 — 위상 사실일 뿐, 순서 선택은 Delivery Planning)

- u22, u23, u26, u27 — 서로 의존 없음(위상상 4개 동시 가능).
- u28은 u22에만 의존 — u23·u24와 위상상 독립.
- u24·u25는 u22+u23에 의존하고 서로는 독립.
- u29(Could)는 u23·u24에 의존 — **생략 가능 단위**: 어느 단위도 u29에 의존하지 않으므로 빠져도 DAG가 깨지지 않는다.

## Assumptions & Open Questions

- [assumption] u22와 u28이 공유하는 `colors.ts`는 의존 간선이 아니라 파일 충돌 관리 문제다(u28 → u22 간선은 빈 상태 부품 때문) — 실행 순서는 Delivery Planning이 정한다.
