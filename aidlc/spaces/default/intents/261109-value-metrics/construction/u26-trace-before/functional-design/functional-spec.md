# 기능 명세 — u26-trace-before

> 입력: `inception/units-generation/unit-of-work.md`(U26)·`unit-of-work-story-map.md`(US6.1~6.3), `inception/user-stories/stories.md`(AC6.x·R-11), `inception/requirements-analysis/requirements.md`(FR6), `inception/domain-design/components.md`(server-u9-traceability·web-u9), `inception/contract-design/contract-summary.md`(C46), `inception/refined-mockups/mockups.md` 4절. 워크플로·상태 전이의 원천은 이 문서, 엔티티 모양은 `entities.md`, 판정·표시 규칙은 `rules.md`가 원천이다. 이 단위는 US6.1·US6.2·US6.3을 구현한다.

## 워크플로 (원천)

### W1 — 판정 확장과 네 경로 전파 (US6.2, BR241)

1. 스냅샷을 읽는 기존 자리에서, 인텐트마다 세 값이 이미 계산된다: 완료 여부(completed), 기록 유무(hasTrace), 코드 생성 추적 파일 유무(hasCodeGenTraceability). 여기에 같은 읽기 결과의 read issues에서 읽기 불확실성(codeGenReadUncertain — BR241.5)을 파생한다. 새 읽기는 없다.
2. `decideTraceState`가 BR241.2의 순서로 판정한다 — 신설 분기는 "완료 + 기록 있음 + 추적 기록 없음 + 읽기 확실 → before-tracing" 하나다. 읽기 문제로 코드 생성 파일이 빠졌을 수 있으면 traced에 머문다(보수적 판정 — FR6.4·FR6.3 보호).
3. 네 경로(인텐트 요약 C15, 목록 행 캐시 재사용, 추적 상세 `/intents/:key/trace`, `/trace` 목록)는 판정을 다시 하지 않고 같은 출력을 나른다(BR241.4). 판정 함수는 한 곳(trace-state)에만 있다.
4. 게이지·끊김 집계(summarizeChain·buildChain)는 손대지 않는다(BR243.3) — 분류만 더해진다.

### W2 — 도입 전 목록 줄 렌더링 (US6.1, BR242)

1. `/trace` 목록 행의 traceState가 before-tracing이면, 줄 맨 앞에 상태 배지(ko "도입 전" / en "Before tracing")를 그린다(BR242.1).
2. 인텐트 이름이 주 표기, 비율(0/8 형태)·끊김 수는 강조 없는 보조 글자로 뒤에 둔다(BR242.2) — 끊김은 비표시가 아니라 보조 글자다.
3. 배지 옆 설명 문구는 두지 않는다(BR242.3).
4. 다른 분류(traced·not-yet·none)의 줄은 바이트 하나 바뀌지 않는다(BR242.4) — 실제 끊김이 있는 완료 인텐트는 지금처럼 보인다.

### W3 — 알 수 없는 값 폴백 (BR243.1)

1. 화면 소비자(TraceListPage 목록 줄·펼침 상세, TraceSummaryLine, TraceTab)가 모르는 traceState 값을 받으면 **필드가 없을 때와 같은 기존 표시**(hasTrace 기준)로 폴백하고 던지지 않는다 — 새 분기는 아는 값에만 반응하므로 모르는 값은 자연히 기존 표시로 떨어진다. 이 공통 규칙을 이 단위가 시험으로 고정한다. (C46의 "(none 표시)" 괄호를 이 뜻으로 좁혔다 — 기록 있는 응답에서 게이지를 감추면 FR6.3 위반이 되기 때문. 검토 R-02.)

## 상태 기계

traceState 분류(상태 기계가 아니라 스냅샷마다 다시 계산되는 판정이지만, 값 사이 관계를 전이 그림으로 적는다 — 인텐트의 기록이 바뀌면 다음 스냅샷에서 아래 방향으로만 움직인다):

```mermaid
stateDiagram-v2
    none --> not_yet: 기록 생김 (미완료)
    none --> before_tracing: 기록 생김 + 완료 (코드 생성 기록 없음)
    not_yet --> traced: 코드 생성 추적 파일 생김
    not_yet --> before_tracing: 완료됨 (코드 생성 기록 없이)
    before_tracing --> traced: 코드 생성 추적 파일 생김 (소급 추가)
    traced --> traced: 불변 (한 번 traced면 기록이 지워지지 않는 한 유지)
```

<!-- Text fallback: none(기록 없음)에서 기록이 생기면 not-yet(미완료) 또는 before-tracing(완료). not-yet에서 코드 생성 추적 파일이 생기면 traced, 그 전에 완료되면 before-tracing. before-tracing에서 코드 생성 기록이 소급 추가되면 traced. traced는 기록이 있는 한 유지. -->

## 파생 보기 — 엔티티 관계

```mermaid
erDiagram
    TraceStateInput ||--|| TraceState : "decideTraceState"
    TraceStateInput {
        boolean completed
        boolean hasTrace
        boolean hasCodeGenTraceability
    }
    TraceState {
        string value "traced | not-yet | none | before-tracing"
    }
```

<!-- Text fallback: TraceStateInput(완료 여부, 기록 유무, 코드 생성 기록 유무) 세 값이 decideTraceState를 거쳐 TraceState 네 값 중 하나가 된다. 원천은 entities.md의 YAML. -->

## 파생 보기 — 규칙 요약

BR241 판정 3 + 일관성 1, BR242 표시 4, BR243 호환·경계 3 — 원천은 `rules.md`의 YAML. 핵심: "추적 기록" = 코드 생성 추적 파일(BR241.1), 신설 분기는 "완료 + 기록 있음 + 추적 기록 없음"(BR241.2), 불변식은 구조로 성립(BR241.3), 표시 변경은 목록 줄만(BR242.4·BR243.2).

## 경계·비범위

- server-u9 `trace-state.ts`의 순수 판정 확장(+ 판정 입력에 읽기 불확실성 파생 1곳) + 계약 열거 값 1개 추가 + web-u9 목록 줄 표시 — 그 밖의 파일은 반경 밖.
- 게이지·끊김 계산, 목록 펼침 상세·추적 탭·요약 줄 표시, TraceIndex·chain 구조, 목록 정렬(끊김 내림차순)은 불변(BR243.2·243.3·243.4). 끊김 큰 도입 전 행이 목록 위쪽에 오는 것과 펼침 상세의 끊김 표시는 이번 범위 밖 — 게이트에서 요청자가 확인한다.
- 샘플(데모) 데이터에 도입 전 모양의 인텐트가 없으면 시험 fixture로만 검증한다 — 데모 데이터 확장은 이 단위의 요구가 아니다.
- **실측 확인 단계(검토 R-06)**: 이 단위의 Code Generation 마지막 또는 Build and Test에서 실제 모드로 로컬 실행해 실측 두 사례(`starter-kit-polish`·`intent-coach-chatbot`)의 판정 결과와 읽기 문제(too-many-files 등) 유무를 확인하고, 그 **요약만**(사내 데이터 자체는 커밋 금지 — project.md Forbidden) code-summary에 남긴다. 읽기 문제로 traced에 머무는 사례가 나오면 그 사실을 요청자에게 보고한다.

## 상류 AC 갱신 (FD 확정의 귀결 — R-11 순서 ③)

R-11이 지정한 순서(① 정의 → ② 규칙 → ③ AC 갱신)의 ③이다. 상류 문서를 고쳐 쓰지 않고 여기 적는다(u23 선례):

- **AC6.2.1** (판정 규칙 확정): Given 실제 모드의 완료 인텐트가 추적 파일·매트릭스 행은 있으나 **코드 생성 추적 파일이 하나도 없고 읽기 문제도 없음**(실측 사례 `starter-kit-polish` 류의 모양), When 추적 목록을 보면, Then traceState가 `before-tracing`("도입 전")으로 분류된다.
- **AC6.3.2** (정의 확정): Given **코드 생성 추적 파일이 하나라도 있거나, 읽기 문제로 빠졌을 수 있는** 인텐트, When 판정하면, Then "도입 전"으로 분류되지 않는다(BR241.3·241.5).
- **U20 AC7.3.2** (한 칸 대체 — 검토 R-05): "완료 인텐트는 traced 유지"는 "완료 + 기록 있음 + 코드 생성 기록 없음 + 읽기 확실" 칸에 한해 before-tracing으로 대체된다(FR6.2가 요구한 교정). U20 결정표 시험의 해당 행과 "세 값 중 하나" 단언은 네 값으로 갱신하되 단언 수는 줄이지 않고 이유를 코드 요약에 남긴다.

## Assumptions & Open Questions

- [assumption] 실측 사례의 데이터 모양(완료 + 설계/검증 기록 있음 + 코드 생성 추적 파일 없음)은 questions 파일의 가정 1을 따른다 — 어긋나면 R-11의 지정대로 요구 수준 충돌을 요청자에게 보고한다.
