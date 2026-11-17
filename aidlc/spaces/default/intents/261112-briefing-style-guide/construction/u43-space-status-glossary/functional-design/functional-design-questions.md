# 기능 설계 질문 — U43 u43-space-status-glossary

> 입력:
> - `inception/units-generation/unit-of-work.md`(U43): "막힘"의 정의는 FD, 용어집 표를 진입 금지 문자열에 넣을지는 FD
> - `inception/user-stories/stories.md`
>   - US10.1(AC10.1.1~AC10.1.4): 카드 위치, 동점 순서는 FD
>   - US11.1(AC11.1.1~AC11.1.3): 대상 용어 목록은 FD
>   - US11.2(AC11.2.1~AC11.2.2)
> - `inception/requirements-analysis/requirements.md`(FR10.1, FR11.1, FR11.2)
> - `inception/contract-design/contract-summary.md`
>   - C49: GET `/api/v1/anomalies/spaces`. 스페이스마다 진행 중·완료·막힘 수, 가장 심각한 특이점 1개, `stale`
>   - C59: 자리 `dashboard.team-status`. 대시보드 맨 아래이고 등록은 U43이다. 그래서 카드 위치는 계약대로 대시보드 맨 아래다.
>   - C62: 용어집, `src/shared/glossary/`
> - 지금 코드
>   - `src/server/u11-briefing/anomalies/detect.ts`: 종류 8개와 `ANOMALY_RULES`. `compareAnomalies`의 순서는 심각도 → 종류 순서 → 대상 키 → id다.
>   - `scope.ts`: 스페이스별 버킷이 이미 있다.
>   - `src/shared/contracts/status-group.ts`
>   - `src/web/u8-reports-analytics/messages.ts`: 대시보드 히어로 라벨 넷
>   - `src/web/u10-value-insights/messages.ts`: 지렛대, 감사 가능성
>
> 답은 한 묶음씩 받는다. 파일을 직접 고치거나 대화로 답해도 된다.

## Q1. "막힘" 인텐트를 무엇으로 셀까요?

카드의 "막힘" 수는 특이점 규칙과 맞춰야 합니다(AC10.1.1). 지금 특이점 가운데 "멈춰 있음"에 가까운 것은 둘입니다.
- `decision-pending`(승인 대기): 기다린 시간과 상관없이 low부터다. 24시간 이상이면 medium, 72시간 이상이면 high다.
- `stage-dwell`(승인 대기가 아닌 열린 단계): 3일 이상이면 medium, 7일 이상이면 high다.

`human-wait`는 이미 끝난 단계의 대기라서 뺍니다.

A. 진행 중 인텐트 가운데, 그 인텐트·단계에 위 둘 중 **medium 이상** 특이점이 하나라도 있는 것 (추천)
   - 승인을 24시간 넘게 기다리거나, 한 단계에 3일 넘게 머문 인텐트다. 인텐트 하나는 한 번만 센다.
   - 특이점 목록과 같은 임계값을 쓰므로 "막힘 2"와 목록의 두 줄이 맞는다.
B. 진행 중 인텐트 가운데 지금 승인을 기다리는 것(`decision-pending`, 시간 무관)
   - 지금 사람 차례인 인텐트 수다. 막 승인 요청이 온 것도 막힘으로 센다.
C. 진행 중 인텐트 가운데 심각도 **high** 특이점이 있는 것(종류 무관)
   - 가장 엄격하다. 숫자가 작고, 비용 급증 같은 "막힘"이 아닌 것도 들어간다.
X. Other (please specify)

[Answer]: A

## Q2. 한 줄 풀이를 달 용어는 어디까지일까요?

AC11.1.1의 예는 "사람 차례", "사람 N시간 → M시간 분량 · ×K", "자동화율"입니다. 같은 용어는 모든 화면에서 한 용어집의 같은 풀이를 씁니다(AC11.1.2). 브리핑 사실 묶음에도 같은 용어 id가 실립니다(AC11.2.1).

A. 지표 여섯 (추천)
   - 대시보드 히어로 넷: 사람 차례, 사람 결정 추적률, 자동화율, 비용
   - 지렛대(사람 N시간 → M시간 분량 · ×K): 대시보드 히어로와 인텐트 상세 KPI
   - 감사 가능성(확인 비율): 가치 화면
   - 이 여섯은 사실 묶음의 출처(`u10.value.leverage`, `u10.value.assurancePct`, `u9.trace.*`, `u5.ledger.*`)와 바로 이어진다.
B. 예시 셋만: 사람 차례, 지렛대, 자동화율
   - 가장 작고, 화면 두 곳에만 붙는다.
C. A + 팀 상황 카드의 "막힘"과 특이점 종류 여덟(모두 14)
   - 특이점 이름까지 풀이한다. 문구가 많아져 지연 청크가 커진다.
X. Other (please specify)

[Answer]: A

## Q3. 팀 상황 카드는 몇 개를, 어떤 순서로 보일까요?

카드는 대시보드 맨 아래 자리(`dashboard.team-status`, 계약 C59)에 스페이스마다 한 장입니다.

A. 모든 스페이스, 급한 순 (추천)
   - 순서는 가장 심각한 특이점의 심각도 → 막힘 수(많은 순) → 스페이스 이름이다.
   - 개수 상한은 없다. 좁으면 줄을 바꿔 감싼다.
   - 실제 데이터의 스페이스 수가 많지 않고, 급한 팀이 앞에 온다.
B. 급한 순 6장과 [모두 보기]
   - 스페이스가 많아도 대시보드가 길어지지 않는다. 대신 [모두 보기]가 가는 화면이 하나 더 필요하다.
C. 모든 스페이스, 이름 순
   - 자리가 늘 같아 찾기 쉽다. 급한 팀을 눈으로 찾아야 한다.
X. Other (please specify)

[Answer]: A
