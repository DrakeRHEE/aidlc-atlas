# 확장성 설계 — U32 u32-anomalies

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.325~1.327), `performance-requirements.md`(NFR1.321~1.323), `performance-design.md`(1~3절), `functional-design/functional-spec.md`(1절). 대조한 코드: `src/server/u8-reports-analytics/value-metrics/index.ts`(`rememberChart`, hero 캐시 넣기 조건), `src/server/record-reader/extras.ts`(`cachedFile`).

## 1. 규모와 계산량 (NFR1.325)

| 입력 | 규모 목표 | 계산 |
|---|---|---|
| 진행 중 인텐트 | 2,000 | 인텐트마다 실행·이벤트를 한 번 훑는다. 실행과 이벤트는 문 답을 인텐트 키로 한 번 묶은 Map에서 꺼낸다 |
| 스페이스 | 200 | 비용 중앙값은 스페이스마다 한 번 정렬한다(비용 있는 인텐트 수만큼) |
| 결정 필요 행 | 스페이스마다 64 KiB 파일 하나 | 64 KiB 안의 행 수는 수백 개다. 행마다 특이점 하나를 만들고 id 해시를 한 번 구한다 |
| id | 특이점 수 | SHA-256 한 번(짧은 입력). 특이점 수에 선형이다 |
| 정렬 | 특이점 수 n | 조직 목록 한 번, O(n log n). 범위 색인은 정렬된 목록을 나눠 담으므로 다시 정렬하지 않는다 |

선형성은 perf 시험의 1,000 대비 2,000 중앙값 비(2.5 이하)로 확인한다(performance-design.md 5절).

## 2. 메모리 (NFR1.326)

- 목록은 하나다. 키는 `snapshotId|mappingVersion|dataMode|asOf`다. 조직 목록 배열 하나와, 같은 객체를 가리키는 범위 색인 둘(`bySpace`·`byIntent`)을 든다. 색인은 참조만 담으므로 목록 크기의 몇 배가 되지 않는다.
- 새 키의 목록이 들어오면 앞 것을 버린다(참조 하나를 바꿈). 지난 스냅샷의 목록은 들어오지 않는다(3절).
- deferred-backlog 해석 결과는 record-reader의 `cachedFile`이 다른 스페이스 파일과 같은 규칙으로 들고 있다. 파일 하나에 64 KiB 상한이 있다.
- 확인: perf 파일 안에서 같은 스냅샷의 두 번째 요청이 `builds`를 늘리지 않는지, 조직 답 직렬화가 1 MB 이하인지 본다. 따로 memory 프로젝트 시험은 두지 않는다(NFR1.326이 perf 판정 하나로 정함).

## 3. 동시 요청 (NFR1.327)

- 새 공유 장치(진행 중 Promise 공유)는 두지 않는다. 기존 U8 캐시 방식이다.
- 같은 스냅샷에 동시 요청 둘이 오면 둘 다 계산할 수 있다. 판정이 결정적이라(BR323.3) 답은 같다. 계산은 동기 구간(마지막 await 뒤)에서 돌아 한 이벤트 루프 차례 안에 끝나므로, 두 계산이 섞이지 않는다.
- 넣기 조건은 이렇다. 다 만든 목록은 그 순간 `store.get().snapshotId`가 목록의 snapshotId와 같을 때만 넣는다. 계산하는 동안 스냅샷이 바뀌었으면 답은 그대로 돌려주지 않는다. 시도 끝에서 스냅샷 id를 비교하므로 RETRY가 된다. 목록에도 넣지 않는다.
- `withStableSnapshot` 재시도는 요청마다 따로 돈다.
- 시험: 동시 요청 둘(`Promise.all`)의 답 본문이 바이트 같다. 문 하나가 답하는 동안 스냅샷을 바꾸는 가짜로 RETRY가 일어나고, 지난 스냅샷의 목록이 남지 않는다(`memoSnapshotId`를 확인).

## 4. 스냅샷 읽기에 주는 부담

- record-reader가 스페이스마다 deferred-backlog 파일 하나를 더 연다. 파일이 없으면 열기 실패(ENOENT) 하나로 끝난다. 출처마다 동시 읽기 2개 제한(`limitFs`)과 출처 시간 제한 10초는 그대로다.
- 기존 수집 시험과 U2 읽기 시간 시험이 그대로 녹색이면 된다. 데모 세계에 파일 하나를 더하는 것은 측정 범위 안이다.

## 5. 범위 밖

로컬 단일 프로세스 앱이라 수평 확장, 여러 프로세스 사이의 캐시 공유, 오래 두는 저장은 없다(팀 관행 Deployment).
