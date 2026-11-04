# 성능 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/performance-requirements.md`(NFR1.34~NFR1.40), `scalability-requirements.md`(NFR1.41~NFR1.44), `construction/u4-decisions-time/functional-design/functional-spec.md`(W17~W21), `logical-components.md`, U3 `nfr-design/performance-design.md`(캐시 열쇠 방식).

| 요구 | 설계 |
|---|---|
| NFR1.35 인텐트 API (캐시 있음 200ms / 없음 500ms) | 색인 하나(`index.ts`)를 (snapshotId, 매핑표 버전)으로 둔다. 캐시 없음일 때 **요청한 인텐트만 먼저** `buildTimeline`(인텐트 하나, O(항목 수))으로 만들어 응답하고, 전체 색인은 같은 요청 안에서 만들지 않는다(찾기·숫자 요청이 처음 올 때 만듦). 만든 인텐트 결과는 전체 색인을 만들 때 다시 쓴다(같은 객체, NFR1.44). 5,000 항목 인텐트: 한 번 훑기(단계·단위 갱신, 합치기 10분 창은 같은 파일 안 앞으로 보기 포인터) |
| NFR1.37·NFR1.38·NFR1.39 찾기·숫자·최근 | 전체 색인을 만들 때 (1) 점 있는 이벤트 배열을 최신순으로 정렬해 두고(최근 5건 = 앞에서 거르기) (2) 이벤트마다 찾기 글자(질문·답·Feedback·note·리뷰어·사람 이름 정규화)를 한 번 만든다 (3) 인텐트별 C12 합계(완료 실행 경과·대기·사람/AI 수·참여자 집합)를 미리 계산한다. 범위 합계는 C11 `listIntents`로 범위 인텐트를 얻어 미리 계산한 값을 더한다(O(범위 인텐트 수)). 찾기는 최신순 배열을 한 번 훑으며 조건 확인, 20개를 채우고도 `total`을 위해 끝까지 센다(20,000 이하라 300ms 안) |
| NFR1.34 인텐트 상세 1초 | 화면이 stages·events·outputs 세 요청을 동시에 보내고, C12 계산은 화면에서 한 번(`useMemo`, 열쇠 = 응답 + 고른 단계). U5·U6 자리는 따로 요청해 늦어도 막지 않는다 |
| NFR1.36 그래프 500ms | `layoutGraph(events, segments, lanes, width)`가 좌표를 한 번 계산(O(점 수)). SVG는 점·선을 요소 하나씩(2,000개 + 구간 수). 점 상세는 이미 계산된 값으로 `Popover`를 연다(100ms). 레인 접기 상태가 바뀌어도 좌표 계산만 다시 |
| NFR1.40 산출물 열기 | 서버: 목록 확인(Set) + 한 번 읽기. 화면: 256KB 이하 .md만 동적 import한 마크다운 구성 요소로, 넘으면 `<pre>` 글자(꾸미지 않음). 동적 import는 처음 한 번만 받는다 |
| NFR1.43 화면 목록 | 피드 200줄씩([더 보기]), 표로 보기 50개씩, 찾기 20개씩(서버 쪽 나눔) |
| NFR1.44 색인 하나 | 위 설계. 인텐트 상세가 먼저 만든 인텐트 결과는 `Map<intentKey, Timeline>`에 들어가고 전체 색인은 그 Map을 채워 완성한다. snapshotId·매핑표 버전이 바뀌면 Map째 버린다 |

## 측정 방법

- 합성 스냅샷: `tests/u4-decisions-time/fixtures/synth-timeline.ts`(설계 한계 규모, 시드 고정, 실제 사건 모양을 줄인 지어낸 값). U3 `synth-directory.ts`를 넓혀 감사 기록 항목을 붙인다.
- 서버 목표는 Vitest 통합 시험(Fastify inject), 화면·마크다운 목표는 Playwright chromium(NFR1.40). CI 2배 여유.

## Assumptions & Open Questions

None.
