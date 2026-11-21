# 단위 사이 추적 — 특이점·브리핑·스타일 가이드 인텐트 (단계 10)

> 입력: `aidlc engine sensor-traceability --stage build-and-test` 출력(2026-11-20, Loop-back 1 뒤), U30~U46 `code-generation/traceability.json`, `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`.

## 판정

**도구 판정: pass false — 덮이지 않은 ID 하나(NFR12).** 이 ID는 이 단계(Build and Test)가 직접 채우는 검증 기록 요구다. 아래 "덮이지 않은 것"대로, 이 단계의 증거로 채워지는지를 게이트에서 요청자가 본다.

| 묶음 | 개수 | 덮임 |
|---|---|---|
| 기능 요구 FR1~FR13의 하위 요구 | 63 | 63 |
| 비기능 요구 NFR1~NFR12 | 12 | 11(NFR12 빼고) |
| 인수 기준 AC | 227 | 227 |
| 합 | 302 | 301 |

## 요구별 덮임

| 요구 | 하위 개수 | 덮는 인수 기준·단위 | 판정 |
|---|---|---|---|
| FR1 특이점 감지 | 6 | AC1.1~AC1.5 — U32, FR1.3은 AC3.8(U44 조직 줄)로도 | 덮임 |
| FR2 사실 묶음 | 5 | AC2.1~AC2.4 — U33, U34(가명), U43(용어), U44(조직) | 덮임 |
| FR3 브리핑 | 10 | AC3.1~AC3.8 — U33, U35(Bedrock), U36(통제), U44(조직) | 덮임 |
| FR4 바깥 전송 통제 | 8 | AC4.1~AC4.5 — U35, U36 | 덮임 |
| FR5 토큰·글자 | 8 | AC5.x — U37, U38 | 덮임 |
| FR6 공용 부품 | 7 | AC6.x — U38, U36(카드), U45(React 글자) | 덮임 |
| FR7 읽기 견고함 | 5 | AC7.x — U31, U32 | 덮임 |
| FR8 공용 헬퍼 | 3 | AC8.x — U30 | 덮임 |
| FR9 화면 다시 스타일 | 5 | AC9.x — U39~U42 | 덮임 |
| FR10 팀 상황 | 1 | AC10.1 — U43 | 덮임 |
| FR11 용어 풀이 | 2 | AC11.x — U43 | 덮임 |
| FR12 빈 상태 | 1 | AC12.x — U46 | 덮임 |
| FR13 내보내기·차이 | 2 | AC13.1·AC13.2 — U45 | 덮임 |
| NFR1~NFR11 | 11 | 단위마다의 하위 NFR(NFR1.3xx·1.4xx 등) | 덮임 |
| **NFR12 검증 기록** | — | 아래 | **덮이지 않음(이 단계 소유)** |

## 덮이지 않은 것

**NFR12 검증 기록.** 단위 셋이 자기 하위 항목을 Build and Test로 넘겼다(`Deferred`).

| 하위 항목 | 단위 | 넘긴 내용 | 이 단계의 증거 |
|---|---|---|---|
| NFR12.351 | U35 | U36이 실제 모드를 켠 뒤 Build and Test의 수동 호출 1회 | 실제 Bedrock 1회 확인(build-and-test-summary.md) |
| NFR12.361 | U36 | 요청자가 승인한 실제 Bedrock 호출 1회(team.md Q3 B) | 위와 같음 |
| NFR12.432 | U43 | 캡처 점검 목록(팀 상황 카드 라이트·다크, 풀이 여섯 글자)을 요청자가 본다 | `screen-captures.md`(01-dashboard 라이트·다크 — 팀 상황 카드는 대시보드 맨 아래) |

나머지 NFR12 하위 항목 열한 개(U31·U33·U34·U35 NFR12.352·U39·U40·U41·U42·U43 NFR12.431·U45·U46)는 각 단위에서 덮였다.

## 이 단계에서 고친 추적 기록

- **AC1.3.2**(브리핑 꺼짐이면 가짜 클라이언트 호출 0): U32가 "모델 클라이언트를 더하는 단위(U33)가 맡는다"며 `Deferred`로 넘겼는데, U33 추적표에는 이 ID가 없었다. 실제로는 U33 `tests/u33-briefing-thread/server/service-states.test.ts`(꺼짐 상태에서 GET·POST 뒤 `port.calls` 0)가 덮는다. 그래서 U32 `code-generation/traceability.json`의 그 줄을 `OK`, 대상 그 시험 파일로 고쳤다. 코드는 바뀌지 않았다.

## 이 단계의 증거로 채움 (2026-11-20)

- NFR12.351·NFR12.361: 실제 Bedrock 확인 호출이 Loop-back 2 뒤 `done`으로 통과했다(build-and-test-summary.md "실제 Bedrock 1회 확인").
- NFR12.432: 요청자가 캡처가 기준에 맞는다고 판정했다(7593564f, `screen-captures.md`).
- 그래서 도구가 세는 NFR12 하나는 이 단계의 증거로 채워진다. 도구 판정은 각 단위 추적표의 `Deferred` 줄을 보므로 그대로 false로 나온다. 단위 추적표는 바꾸지 않았다(그 단위가 만든 기록이 아니라 이 단계의 증거이기 때문).

## Assumptions & Open Questions

- 없음.
