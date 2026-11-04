# 확장 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`scalability-requirements.md(NFR1.49~NFR1.51), `performance-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.49 설계 한계 규모 | 묶음 만들기는 항목 수에 비례(한 번 훑기). 요청은 범위 안 인텐트 수 × 그 인텐트의 StageCost 수에 비례. 순위 20개, `/cost/intents` 50개로 응답 크기 고정. 성능 시험은 U4 `synth-timeline.ts`처럼 시드 고정 합성 스냅샷(`tests/u5-cost/fixtures/synth-cost.ts`, 저장소에 데이터 파일 없이 코드로 생성) |
| NFR1.50 메모리 20MB | StageCost는 작은 얼린 객체(센트 정수, 몫 배열, 날짜 글자 참조). 모델·에이전트 이름은 스냅샷의 `fields` 글자를 잘라 만든 글자(짧음). 인텐트별 전체 합·끝난 단계 유무는 숫자·불리언 |
| NFR1.51 캐시 한 벌 | `index.ts`는 `{ snapshotId, bundle }` 한 칸만 둔다. 새 snapshotId면 칸을 바꿔 이전 묶음의 참조가 남지 않는다. 시험: WeakRef로 이전 묶음이 gc 뒤 사라짐 |

## Assumptions & Open Questions

None.
