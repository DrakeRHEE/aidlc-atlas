# 확장 설계 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-requirements/scalability-requirements.md`(NFR1.16~NFR1.19), `reliability-requirements.md`(NFR6.22), `construction/u2-ingestion/functional-design/rules.md`(BR10, BR12.3), `logical-components.md`.

로컬 단일 사용자 앱이다. 프로세스 하나, 서버 한 대. 여러 사용자는 다음 인텐트(deferred-backlog.md "사내 AWS 웹앱 전환")에서 다룬다.

| 요구 | 설계 |
|---|---|
| NFR1.16 읽은 뒤 rss 500MB 이하 | 커서는 해석 결과(`parsed`)만 들고 파일 원문 바이트는 들지 않는다(읽은 버퍼는 해석 뒤 버림). 질문·답 본문은 계약 C9(`answerText`는 "원문 그대로")대로 자르지 않고 전부 든다. 시연 규모 20,000항목 × 항목당 수 KB면 수십 MB라 500MB 안이다. 스냅샷을 바꿔 끼우면 이전 스냅샷은 참조가 사라져 수거된다(색인을 이전 스냅샷과 나누지 않고, 커서 `parsed`만 공유). 시험: 합성 기록을 읽고 `global.gc()`(시험 실행 옵션 `--expose-gc`) 뒤 `rss` 확인 |
| NFR6.22 받는 바이트 150MB, 동기화 중 1GB 기대(받은 바이트의 6배 이하, CI Pipeline 단계에서 고침) | 자체 HTTP 클라이언트가 응답 본문을 받는 동안 바이트를 센다. 합이 상한(기본 200MB, 시험용 설정 `ATLAS_GIT_MAX_BYTES`)을 넘으면 `AbortController.abort()` → `failureReason: read-error`, 문장 "저장소가 너무 큼". 상한은 NFR6.22의 200MB를 쓴다(NFR6.21 문장의 "500MB 초과"는 NFR6.22로 정한 값보다 앞선 표현이고, 이 설계와 구현은 200MB 하나를 쓴다). 메모리를 줄이는 방법: 자체 클라이언트는 응답 본문을 모으지 않고 받은 조각을 그대로 라이브러리에 넘긴다(복사본을 만들지 않음). pack을 메모리에 모으는 것은 isomorphic-git 자체 동작이라 바꾸지 않는다. 따라서 "50MB pack에서 평소 + 150MB 이하"는 라이브러리의 pack 버퍼(약 1배)와 색인 작업(약 1배)에 여유를 더한 기대치이며, 시험은 이를 측정해 넘으면 실패로 둔다. 동기화가 동시 3개이므로 이론상 최악은 평소 + 3 × 400MB다. 1GB 기대치는 출처 하나 기준이며, 시연 규모(수십 MB 이하)에서는 셋이 겹쳐도 수백 MB 안이다. 동시 수는 3으로 고정하고 설정 항목을 늘리지 않는다. README "알려진 한계"에 이 최악 값을 적는다 |
| NFR1.17 출처 수 경고 | 등록 수에 상한이 없다. 계약을 늘리지 않고 설정 화면이 `GET /sources` 목록 길이가 20을 넘으면 문구를 보인다. 서버 로그에도 warn 한 줄(NFR6.20) |
| NFR1.18 Git 동기화 동시 3개 | `createLimiter(3)`(작은 세마포어, 의존성 없음)로 동기화를 감싼다. 넘치는 출처는 등록 순서대로 줄 선다. 시험: 가짜 Git 서버 5개에서 동시 연결 수의 최대값이 3 |
| NFR1.19 파일 읽기 동시성 | U1의 출처당 동시 읽기 2개와 libuv 스레드 풀 16(`UV_THREADPOOL_SIZE`를 `npm start` 스크립트에서 설정)을 그대로 쓴다. Git 동기화 3개가 더해져도 동기화 쪽 파일 쓰기는 동기화당 하나씩 차례로 하므로 스레드 풀을 다 차지하지 않는다 |

## 크기 기준 요약

| 항목 | 시연 규모 | 설계 한계(이번 인텐트) |
|---|---|---|
| 출처 | 10 | 상한 없음, 20 초과 경고 |
| 감사 기록 항목 | 20,000 | rss 500MB 안 |
| 받는 저장소 | 수십 MB | 동기화 한 번 150MB |
| 동시 Git 동기화 | 3 | 3 고정 |

## Assumptions & Open Questions

None.
