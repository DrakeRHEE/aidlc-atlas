# 성능 시험 안내 — AIDLC Atlas 화면·플러그인 인텐트

> 입력: U15~U21 `nfr-requirements/performance-requirements.md`·`nfr-design/performance-design.md`, `vitest.config.ts`(`perf`·`memory` 프로젝트), team.md(한도 올리지 않음, CI 배수 2).

## 시간 한도 (perf 그룹 — 모든 프로젝트 뒤 한 파일씩 단독 실행, `fileParallelism: false`)

| 시험 | 무엇 | 한도(로컬 / CI ×2) |
|---|---|---|
| `tests/u15-plugin-records/server/perf/plugin-read.perf.test.ts` | 200개 플러그인 폴더 첫 읽기 / 재읽기 / 샘플 첫 읽기 | 1,000ms / 200ms / 200ms |
| `tests/u16-plugin-adoption/server/perf/adoption.test.ts` | 카탈로그·현황 200 프로젝트 cold/bytes, 2,000×50 판정 cold·warm | cold 1,000ms·warm 300ms·4MB |
| `tests/u21-polish-spread/server/perf/spread.test.ts` | 실제 U6를 끼운 첫 확산 요청(지연 메모 첫 계산 포함), 2,000×50 | cold 1,000ms·warm 300ms·응답 4MB |
| `tests/u9-traceability/server/trace-scale.test.ts` | 추적 2,000 인텐트(지난 한도 전부) | 목록 5초·/status 250ms 등 불변 |

## 그 밖의 시간·규모 시험(각 프로젝트 안)

| 시험 | 무엇 | 한도 |
|---|---|---|
| `tests/u11-intent-detail/server/gantt-perf.test.ts` | 500 실행 + **계획된 행 200개 + 묶기**(U17) 행 생성 중앙값 | 로컬 20ms / CI 40ms |
| `tests/u8-reports-analytics/server/scale.test.ts` | 2,000 인텐트에서 분석 **다섯 종류**(U21의 plugin-spread 포함) cold/warm, 선형 2.5배 | cold 1초·warm 100ms |
| U21 `plugin-spread.test.ts`의 순수 접기 케이스 | 2,000×50 접기만(가짜 문·U6 없이) | 1초 안 |
| `tests/u20-trace-chain` 규모 케이스 | 201번째 코드 생성 파일 상한 | 불변 |

## 메모리 (memory 프로젝트, `--expose-gc`)

| 시험 | 무엇 | 한도 |
|---|---|---|
| `tests/u15-plugin-records/server/memory/plugin-memory.test.ts` | 200 플러그인 기록 유지 증가분 | 40MB(요청자 승인으로 조정된 값) |
| `tests/u6-governance/server/memory/governance.memory.test.ts` | U16 분리 필드 2,000×50 증가분(`heapUsed+arrayBuffers`) | 10MB |
| `tests/u9-traceability/server/memory/trace-memory.test.ts` | 추적 캐시(지난 한도) | 60/200/40MB 불변 |

## 묶음 크기 (`node scripts/check-bundle.mjs`)

- 진입 709,610B(불변). 지연 조각: `governance-plugins` 61,440B, `plugin-spread` 4,096B, `explorer-panel` 30,720B, 차트·내보내기 지난 한도.

## 흔들릴 때의 규칙 (team.md)

한도·CI 배수는 올리지 않는다. 예열, 여러 번 재서 중앙값, **시험 나누기**(perf 그룹의 단독 실행이 그 장치 — U16이 U9 trace-scale을, U21 때 perf 그룹에 `fileParallelism: false`를 더함), 재는 구간에서 실제 입출력 빼기로 고친다. 한도 자체를 바꾸려면 요청자와 해당 NFR을 재협의한다(U15의 40MB가 그 사례).

## Assumptions & Open Questions

- 없음.
