# 확장 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.175~176), performance-design 1~2절.

- **노드 2,000개 케이스**(server): 슬러그 맵 구성 1회 + 조회 수가 실행+체크리스트 수와 같음을 확인하고, `meta.pluginStages`에는 일치하는 노드만 실려 응답이 커지지 않음을 확인한다(NFR1.173·NFR1.177).
- **계획된 행 200개 케이스**(web): 기존 `gantt-perf.test.ts`의 500 실행 fixture에 귀속 있는 체크리스트 단계 200개를 더해 같은 한도(로컬 20ms·CI 40ms)로 잰다(NFR1.175).
- **낯선 페이즈 여러 값**: 서로 다른 낯선 `phase` 10개를 넣어도 묶음이 6개를 넘지 않음을 확인한다(NFR1.176).
- fixture는 기존 `tests/u4-decisions-time/fixtures/{timeline-builder,time-inputs}.ts`를 확장한다(선택 파라미터 추가, 기존 호출 불변).

## Assumptions & Open Questions

- 없음.
