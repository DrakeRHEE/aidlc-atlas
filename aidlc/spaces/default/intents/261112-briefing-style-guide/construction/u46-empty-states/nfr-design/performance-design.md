# 성능·묶음 설계 — U46 u46-empty-states

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.461, NFR8.461~8.464), `functional-design/functional-spec.md`(3절 자리 표, 진입 영향), U28 `LazyEmptyState.tsx`(effect 불러오기, 모듈 캐시), `scripts/check-bundle.mjs`, U38 뒤 실측(Node 22 진입 704,790B, 여유 4,820B; empty-states 2,006B / 4,096B).

## 1. 그리는 일 (NFR1.461)

- `LazyEmptyState`는 바꾸지 않는다. 청크는 effect 안의 고정 `import()` 하나로 받고, 받은 부품은 모듈 캐시에 둔다. 그래서 첫 빈 자리 뒤의 빈 자리들은 기다림 없이 그린다.
- 청크 전에는 오늘의 한 줄 문구가 같은 test id 감싸개 안에 보인다. 화면은 이것을 기다리지 않는다.
- 시험: 화면 시험 하나가 `LazyEmptyState`의 청크 불러오기를 늦추는 가짜를 쓴다. 먼저 `empty-state-fallback`(오늘 문구)이 보이고, 풀린 뒤 `empty-state`로 바뀌는지 본다. 같은 파일에서 청크 실패 가짜도 본다. 실패하면 오늘 문구가 남고 다른 자리는 그대로다(NFR6.461).

## 2. 진입 묶음 (NFR8.461·8.462)

| 항목 | 어림(gzip) | 근거 |
|---|---|---|
| 진입 화면의 코드 위치 15곳 호출 | 약 600~900B | `Box` → `LazyEmptyState` + `place`·`fallback`·`testId`, 곳마다 약 40~60B. `place` 값(예: "reports.quality")과 `testId` 문자열도 진입에 들어가며, 이 몫에 포함했다 |
| 자리 id 목록(`EMPTY_PLACE_IDS` 값 표) | 0B | 값 표는 지연 청크에 있다. 진입에는 타입과 호출 곳의 `place` 문자열뿐이다(위 줄에 포함) |
| 문구 24쌍 | 0B | 지연 청크 `empty-states` |
| 합 | 약 600~900B | 목표 +900B |

- 측정은 세 지점이다. 판정은 Node 22 숫자다.
  1. 고치기 전
  2. 진입 화면 호출만 바꾼 뒤
  3. 다 넣은 뒤
- 구간 규칙: +900B 이하면 진행한다.
  - 넘으면 같은 모양의 호출을 그 화면 단위 안의 작은 감싸개 하나로 모은다(예: u8 보고 탭 넷이 `ReportEmpty({ place, key })` 하나를 쓴다).
  - 그 뒤 +1,500B 이하면 진행하고 이유를 적는다.
  - 넘으면 멈추고 묻는다.

## 3. 지연 청크 (NFR8.463·8.464)

| 청크 | 지금 | 이 단위 뒤 어림 | 한도 |
|---|---|---|---|
| empty-states | 2,006B | 약 3,700~4,000B(설명 24쌍 + 자리 id 24개, 검토 뒤 다시 어림) | 4,096B |
| decision-graph | 9,290B | +약 50B | 30,720B |
| plugin-spread | 568B | +약 50B | 4,096B |
| report-charts | 8,590B | +약 50B | 10,905B |
| cost-charts | 50,839B(경로) | +약 100B(도넛·일별) | 153,600B 경로 |
| governance-plugins | 15,485B | +약 300B(다섯 파일) | 61,440B |

- "지금" 값의 출처는 U38 체크포인트 verify의 check-bundle 줄(Node 26)이다. 코드 생성 첫 측정에서 한도에 가까운 청크가 없는지 다시 확인한다.
- `empty-states` 청크는 두 번 잰다. 새 설명을 절반(12쌍) 넣은 뒤에 한 번, 다 넣은 뒤에 한 번이다. 지금 문구 17쌍이 단독 gzip 약 1,400B(쌍마다 약 80B)라, 새 24쌍은 약 1.5~1.9KB이고 다 넣으면 약 3.7~4.0KB로 한도에 아주 가깝다(검토 Minor).
  - 줄이는 방법은 세 가지다. 한글 설명을 한 줄 30자 안으로, 영어 설명을 짧은 문장으로, 자리 id 문자열을 짧게(예: `governance.statusProjects` → `gov.statusProjects`) 한다.
  - 절반 숫자가 2,950B에 가까우면 그 자리에서 요청자에게 물을 선택지 둘을 준비해 둔다. 한도 조정(예: 6,144B)과 청크 나누기(설명 표를 두 번째 지연 청크로)다.
  - 절반에서 2,950B를 넘으면, 나머지 12쌍은 설명을 한 줄 30자(한글) 안으로 줄여 쓴다.
  - 다 넣은 뒤 4,096B를 넘으면 한도를 바꾸지 않는다. 먼저 문구를 줄이고(뜻은 그대로), 그래도 넘으면 멈추고 요청자와 정한다.
- 지연 청크 안의 화면 코드는 진입의 `LazyEmptyState`를 가져온다. 청크끼리 정적으로 가져오지 않는다(check-bundle "not reached statically").
