# 업무 규칙 — U30 u30-shared-helpers

> 입력: `inception/user-stories/stories.md`(US8.1, AC8.1.1~AC8.1.5), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.3, NFR5·NFR9), `inception/domain-design/decisions.md`(ADR-009), `inception/contract-design/contract-summary.md`(C58), `inception/units-generation/unit-of-work.md`(U30 구현 메모), `entities.md`. 규칙 번호는 이 단위의 묶음 BR301~BR305다.

```yaml
rules:
  - id: BR301.1
    statement: 서버의 같은 스냅샷 확인 재시도는 공용 함수 withStableSnapshot(attempt, policy) 하나로 돈다
    category: policy
    applies_to: 서버 단위 문(door)의 재시도 루프
    trigger: 단위 문이 여러 값을 기다린 뒤 같은 스냅샷인지 확인해야 할 때
    logic: IF 한 번의 시도가 RETRY를 돌려주면 THEN 다음 시도로 넘어간다. IF 값을 돌려주면 THEN 그 값을 돌려준다. IF 시도가 던지면 THEN 그대로 던진다(지금 루프와 같음). IF maxAttempts번 모두 RETRY면 THEN policy.exhausted()가 만든 오류를 던진다
    violation: 헬퍼 밖에 MAX_ATTEMPTS 루프가 남으면 이전이 끝나지 않은 것이다
    source: FR8.2, AC8.1.2
  - id: BR301.2
    statement: 한 번의 시도 몸통은 각 자리에 그대로 남는다 — 지금 `continue`하던 곳은 RETRY를, `return`하던 곳은 값을 돌려준다
    category: constraint
    applies_to: 옮기는 20곳(10개 파일)
    trigger: 루프를 헬퍼로 옮길 때
    logic: IF 지금 몸통이 await 뒤 동기 계산 구간("From here to the return there is no await")을 가지면 THEN 그 구간은 시도 안에서 그대로 await 없이 남는다
    violation: 시도 안의 순서·await 위치를 바꾸면 일관성 규칙이 바뀐다
    source: FR8.3, NFR5
  - id: BR301.3
    statement: 다 떨어졌을 때의 오류는 자리마다 지금과 같다
    category: constraint
    applies_to: 옮기는 20곳
    trigger: maxAttempts번 모두 RETRY
    logic: 자리마다 policy.exhausted가 지금 던지는 오류를 만든다 — u5·u6·u7은 HttpError 409 READ_IN_PROGRESS, u8 보고는 ReportRetryError, u8 히어로는 HeroRetryError, u10은 InsightsRetryError, u9는 TraceRetryError, u3 캐시와 u4는 지금의 일반 Error(같은 메시지)
    violation: 응답 상태 코드나 오류 모양이 바뀌면 FR8.3 위반
    source: FR8.3, AC8.1.4
  - id: BR301.4
    statement: 시도 수는 5이고 자리마다 따로 정하지 않는다
    category: constraint
    applies_to: withStableSnapshot
    trigger: 기본값
    logic: maxAttempts 기본값 5(지금 모든 자리의 MAX_ATTEMPTS). 자리별 상수는 지운다. u9가 내보내던 MAX_ATTEMPTS 이름은 시험이 쓰지 않으므로 지운다
    violation: 자리마다 다른 수가 생기면 재시도 동작이 갈린다
    source: FR8.2
  - id: BR302.1
    statement: 화면 데이터 요청은 공용 훅 useResource(key, load, options) 하나로 한다
    category: policy
    applies_to: U4·U6 use-load, U5·U8 차트 요청 쌍둥이(use-chart-request.ts ↔ chart-request.ts)
    trigger: 화면 자리가 서버 값을 요청할 때
    logic: 실제 요청 키는 key + "#" + dataVersion + "#" + reloadTick. IF key가 null THEN 요청하지 않는다. IF 실제 키가 바뀌면 THEN 새로 요청하고 이전 키의 답은 버린다
    violation: 같은 모양의 훅이 단위마다 다시 생기면 이전이 끝나지 않은 것이다
    source: FR8.1, AC8.1.1
  - id: BR302.2
    statement: 나눠 받기(share)와 중지(abort)는 지금 훅의 동작을 그대로 따른다
    category: constraint
    applies_to: useResource
    trigger: 옵션
    logic: IF share THEN 같은 실제 키의 요청은 한 promise를 나눠 받고(지금 U4 sharedRequest — 최대 200개, 실패하면 지움), 중지하지 않는다. ELSE 실제 키마다 AbortController를 두고 키가 바뀌거나 자리가 사라지면 중지한다. 중지된 요청과 ApiAbortedError는 실패로 보지 않는다
    violation: 나눠 받는 요청을 한 자리가 중지하면 다른 자리의 답도 사라진다
    source: FR8.3, AC8.1.4
  - id: BR302.3
    statement: 실패는 그 자리 안에서만 보인다
    category: policy
    applies_to: useResource
    trigger: load가 실패
    logic: failed = true로 돌려준다(셸 알림을 띄우지 않는다). IF failureLog가 있으면 THEN 콘솔에 그 이름과 오류 이름만 남긴다(내용·메시지 없음)
    violation: 실패가 셸 알림이 되거나 오류 메시지 원문이 콘솔에 남으면 지금 동작과 다르다
    source: FR8.3, NFR2
  - id: BR302.4
    statement: 다시 시도는 reload()로 한다
    category: policy
    applies_to: useResource
    trigger: 자리의 [다시 시도]
    logic: reload()가 reloadTick을 올려 같은 key로 다시 요청한다. reload를 쓰지 않는 자리(U4·U6)는 지금처럼 쓰지 않는다
    violation: —
    source: FR8.1
  - id: BR303.1
    statement: 지연 청크 자리는 공용 부품 LazyPlace 하나로 한다
    category: policy
    applies_to: LazyCostCharts.tsx ↔ ReportChartsSlot.tsx 쌍둥이
    trigger: 화면이 지연 청크 하나를 그릴 때
    logic: 불러오는 동안 aria-live 자리 문구, 청크나 그리기가 실패하면 그 자리에만 실패 문구와 [다시 시도], [다시 시도]는 새 lazy 부품으로 청크를 다시 불러옴. 글자·data-testid·로그 이름은 부르는 쪽이 넘긴다
    violation: 쌍둥이 파일이 남거나 testid·문구가 바뀌면 이전이 끝나지 않았거나 동작이 바뀐 것이다
    source: FR8.1, AC8.1.1, FR8.3
  - id: BR304.1
    statement: 옮긴 곳의 기존 시험은 단언 수를 줄이지 않고 통과하고 응답 모양은 같다
    category: constraint
    applies_to: 옮긴 서버 10개 파일, 화면 6개 파일과 그 시험
    trigger: 이전 뒤
    logic: 옮긴 경로의 시험 파일별 단언 수를 이전 전·후로 세어 코드 요약에 적는다. 기대값이 바뀌는 시험이 있으면 이유를 적는다(이 단위는 바뀌지 않는 것이 목표)
    violation: 단언 수가 줄거나 응답 모양이 바뀌면 FR8.3·NFR5 위반
    source: FR8.3, AC8.1.3, NFR5
  - id: BR304.2
    statement: 새 헬퍼 파일은 경로별 커버리지 95% 이상이다
    category: constraint
    applies_to: withStableSnapshot·useResource·LazyPlace 파일
    trigger: verify
    logic: vitest.config.ts PATH_TARGETS에 세 파일을 더하고, 이 단위의 시험만으로 95% 이상을 덮는다(소유 단위)
    violation: 95% 미만이면 verify 실패
    source: NFR9
  - id: BR305.1
    statement: 이 단위 뒤의 새 특이점·브리핑 코드는 처음부터 두 헬퍼를 쓴다
    category: policy
    applies_to: U32·U33·U35·U36·U43(서버 문과 화면 요청)
    trigger: 그 단위들의 코드 생성
    logic: 새 서버 문은 withStableSnapshot, 새 화면 요청은 useResource, 새 지연 자리는 LazyPlace를 쓴다. 각 단위의 코드 요약이 이것을 적는다(units 교차 행). 새 MAX_ATTEMPTS 루프나 새 요청 훅을 만들지 않는다
    violation: 새 코드에 손으로 만든 루프·훅이 생기면 그 단위의 검토 지적
    source: AC8.1.5
```

## 규칙 요약

| ID | 묶음 | 한 줄 |
|---|---|---|
| BR301.1 | 서버 | 재시도는 withStableSnapshot 하나로 |
| BR301.2 | 서버 | 시도 몸통은 자리에 그대로(`continue` → RETRY) |
| BR301.3 | 서버 | 다 떨어졌을 때 오류는 자리마다 지금과 같음 |
| BR301.4 | 서버 | 시도 수 5, 자리별 상수 지움 |
| BR302.1 | 화면 | 데이터 요청은 useResource 하나로 |
| BR302.2 | 화면 | 나눠 받기·중지는 지금 동작 그대로 |
| BR302.3 | 화면 | 실패는 자리 안에서만, 로그는 이름만 |
| BR302.4 | 화면 | 다시 시도는 reload() |
| BR303.1 | 화면 | 지연 청크 자리는 LazyPlace 하나로 |
| BR304.1 | 공통 | 옮긴 곳의 시험 단언 수 유지, 응답 모양 불변 |
| BR304.2 | 공통 | 새 헬퍼 파일 경로 95% |
| BR305.1 | 공통 | 뒤 단위의 새 코드는 처음부터 헬퍼를 씀 |
