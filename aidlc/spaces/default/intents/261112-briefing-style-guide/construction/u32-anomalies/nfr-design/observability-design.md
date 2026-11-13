# 관측 설계 — U32 u32-anomalies

> 입력: `nfr-requirements/observability-requirements.md`(NFR2.328~2.330), `security-requirements.md`(NFR2.324), `security-design.md`(SC-5), `reliability-design.md`(1절, 4절). 대조한 코드: `src/server/u10-value-insights/index.ts`(`log`), `src/server/u7-demo/featured.ts`(`demo-guide-unreadable`), `src/web/app-shell/use-resource.ts`(`failureLog`).

## 1. 서버 로그

| 이벤트 | 언제 | 필드(모두 숫자 또는 열거 값) | 수준 |
|---|---|---|---|
| `anomalies-computed` | 목록을 새로 계산했을 때(목록 적중 때는 없음) | `intents`(진행 중 인텐트 수), `items`(조직 특이점 수, 자르기 전), `high`, `ms`(동기 계산 ms, 반올림), `readState`(조직 범위 값) | debug |
| `anomalies-retry-exhausted` | 재시도 5회가 다 떨어졌을 때 | `attempts` | warn |
| `anomalies-asof-fallback` | 샘플 모드에서 고정 시각이 없어 readAt을 쓸 때(계산마다 한 번) | 없음 | warn |
| `demo-guide-unreadable` | 시작 때 `anomalyAsOf` 키가 있는데 잘못됨 | `reason: 'invalid-anomaly-as-of'` | warn |

- 로그 객체는 `AnomaliesLog` 타입 하나로 만든다(SC-5). 그 타입에는 글자 필드가 이벤트 이름과 readState 열거 값뿐이다.
- 범위 키·라벨·행 제목·경로는 남기지 않는다. 범위의 종류(org·space·intent)도 남기지 않는다. 한 요청 안의 걸러내기는 진단에 필요하지 않기 때문이다.
- 로거는 서버 공용 `logger`를 받는다. 서비스의 로거 타입 `AnomaliesLogger`는 `debug(obj, msg)`·`warn(obj, msg)` 둘이다. U23 `InsightsLogger`와 U7 `DemoLogger`가 같은 모양이다. 계산 줄은 U23 `insights-built`처럼 `debug`로 남긴다. 시험은 기존 `memoryLogger`(`tests/u1-walking-skeleton/server/helpers/log.ts`)로 잡는다.

## 2. 화면 콘솔

| 이름 | 언제 | 인자 |
|---|---|---|
| `u11-anomalies-failed` | `useResource` 실패(자리 셋 공통) | 이름, 오류 이름 — 인자 두 개 |
| `u11-anomalies-place-failed` | LazyPlace 청크·그리기 실패 | 이름, 오류 이름 — 인자 두 개(U30 `errorLog`) |

중지(abort)는 남기지 않는다(U30 규칙).

## 3. 시험

| 시험 | 확인하는 것 |
|---|---|
| O1 | 첫 요청은 `anomalies-computed` 한 줄이고 필드가 숫자다. 같은 스냅샷의 두 번째 요청은 0줄이다 |
| O2 | 재시도가 다 떨어지면 `anomalies-retry-exhausted { attempts: 5 }`다 |
| O3 | 샘플 모드에서 고정 시각이 null이면 계산마다 `anomalies-asof-fallback` 한 줄이다. 실제 모드는 0줄이다 |
| O4 | 화면 실패에서 `console.error`가 인자 두 개로 한 번 불린다. 중지면 0번이다 |
| O5 | 모든 로그 인자에 데모 행 제목·인텐트 라벨·키 표본이 0건이다(security-design.md S7과 같은 시험) |

## 4. 범위 밖

운영 환경이 없어 지표 수집·알림·대시보드는 없다(팀 관행 Deployment). 위 로그가 로컬 진단의 전부다.
