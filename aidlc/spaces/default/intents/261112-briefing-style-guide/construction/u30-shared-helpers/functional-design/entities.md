# 엔티티 — U30 u30-shared-helpers

> 입력: `inception/units-generation/unit-of-work.md`(U30 정의), `inception/units-generation/unit-of-work-story-map.md`(US8.1 → U30), `inception/user-stories/stories.md`(US8.1, AC8.1.1~AC8.1.5), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.3, NFR5), `inception/domain-design/components.md`(snapshot·app-shell 변경, ADR-009), `inception/contract-design/contract-summary.md`(C58 헬퍼 시그니처), 지금 코드(재시도 루프 20곳·웹 훅 넷·지연 자리 둘).
>
> 이 단위는 저장되는 데이터가 없는 공용 코드(library)다. 아래 "엔티티"는 헬퍼가 주고받는 값의 모양이다. 영속 저장소·식별자를 가진 도메인 엔티티는 없다.

```yaml
entities:
  - name: AttemptResult
    description: 재시도 한 번의 결과. 값이거나, "다시"를 뜻하는 표시 하나다.
    attributes:
      - name: value
        type: generic T
        required: false
        constraints: 다시가 아니면 그 시도의 결과 값
      - name: retry
        type: marker
        required: false
        allowed_values: [RETRY]
        constraints: 지금 루프의 `continue`와 같은 뜻 — 다음 시도로 넘어감
    constraints:
      - 값과 다시 표시는 함께 올 수 없다
  - name: RetryPolicy
    description: 한 자리의 재시도 규칙
    attributes:
      - name: maxAttempts
        type: integer
        required: true
        default: 5
        min: 1
        constraints: 지금 모든 자리의 MAX_ATTEMPTS = 5와 같은 값
      - name: exhausted
        type: function returning an error
        required: true
        constraints: 다 떨어졌을 때 던질 오류를 만든다 — 자리마다 지금 던지는 오류와 같다(HttpError 409 READ_IN_PROGRESS, ReportRetryError, HeroRetryError, InsightsRetryError, TraceRetryError, 또는 일반 Error)
    relationships: []
  - name: ResourceRequest
    description: 화면 데이터 요청 하나의 입력
    attributes:
      - name: key
        type: string or null
        required: true
        constraints: null이면 요청하지 않음. 실제 요청 키는 key + "#" + dataVersion(+ "#" + reloadTick)
      - name: load
        type: function(signal) returning a promise
        required: true
      - name: share
        type: boolean
        required: false
        default: false
        constraints: true면 같은 실제 키의 요청을 여러 자리가 하나로 나눠 받는다(지금 U4 sharedRequest). 이때는 중지(abort)하지 않는다
      - name: failureLog
        type: string
        required: false
        constraints: 주어지면 실패 때 콘솔에 이 이름과 오류 이름만 남긴다(지금 차트 요청의 'u13-chart-request-failed'). 내용은 남기지 않는다
  - name: ResourceState
    description: 화면 데이터 요청의 지금 상태
    attributes:
      - name: value
        type: generic T or null
        required: true
        constraints: 지금 실제 키의 답이 왔을 때만 값, 아니면 null
      - name: failed
        type: boolean
        required: true
        constraints: 지금 실제 키의 요청이 실패했을 때만 true(중지된 요청은 실패가 아님)
      - name: reload
        type: function
        required: true
        constraints: 부르면 reloadTick이 올라 같은 key로 다시 요청
  - name: LazyPlaceOptions
    description: 지연 청크 하나를 그리는 자리의 입력(지금 LazyCostCharts·ReportChartsSlot)
    attributes:
      - name: load
        type: function returning a module promise
        required: true
        constraints: 고정 import() 경로 — 시험은 실패하는 loader를 넘길 수 있다
      - name: props
        type: object
        required: true
        constraints: 불러온 부품에 그대로 넘김
      - name: texts
        type: object {loading, failed, retry}
        required: true
        constraints: 자리 주인의 메시지 키로 만든 글자(ko·en)
      - name: testIds
        type: object {loading, failed}
        required: true
        constraints: 지금 data-testid 그대로(u5-charts-loading·u5-charts-failed, u8-charts-loading·u8-charts-failed)
      - name: errorLog
        type: string
        required: true
        constraints: 그리기 실패 때 콘솔에 이 이름과 오류 이름만(지금 'u13-charts-failed')
```

## 요약

- 서버 쪽은 `AttemptResult`와 `RetryPolicy` 둘이다. 재시도 루프의 몸통(한 번의 시도)은 각 자리에 그대로 남고, 루프·시도 수·다 떨어졌을 때의 오류 만들기만 헬퍼로 옮긴다.
- 화면 쪽은 `ResourceRequest`·`ResourceState`(데이터 요청)와 `LazyPlaceOptions`(지연 청크 자리) 셋이다. 지금 훅들이 돌려주는 모양(`value`, `failed`, `reload`)을 그대로 유지해 부르는 쪽 코드의 변경이 가장 작다.
