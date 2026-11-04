# 확장 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/scalability-requirements.md`(NFR1.41~NFR1.44), `performance-design.md`, U2·U3 `nfr-design/scalability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.41 설계 한계 규모 | 모든 계산이 대상 수에 비례(O(n)). 합치기·질문 창은 같은 파일 안 포인터로 찾아 O(n²)가 되지 않는다 |
| NFR1.42 메모리 60MB | 이벤트 객체는 원문 글자를 스냅샷의 `fields` 값 참조로 든다(복사·자르기 없음). 새로 만드는 것: 이벤트 객체(필드 20개 안팎), 찾기 정규화 글자(질문·답 길이만큼 — 가장 큰 몫), 실행 객체, 인텐트별 합계. 찾기 글자는 전체를 정규화한다(BR32.1 그대로, 잘라 내지 않음). 설계 한계 규모의 질문·답 합은 이벤트 20,000 × 평균 수백 자로 수 MB라 60MB 안이다. 코드 생성 때 메모리 시험이 이를 잰다. 만약 넘으면 자르지 말고 그 사실을 보고해 기능 설계를 다시 정한다. 확인: `memory` 시험 프로젝트, gc 뒤 세 번 최소값 |
| NFR1.43 화면 목록 | 서버·화면 쪽 나눔(performance-design.md) |
| NFR1.44 색인 하나 | performance-design.md의 `Map<intentKey, Timeline>` 하나 |

## Assumptions & Open Questions

None.
