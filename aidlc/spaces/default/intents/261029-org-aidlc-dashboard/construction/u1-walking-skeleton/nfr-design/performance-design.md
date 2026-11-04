# 성능 설계 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-requirements/performance-requirements.md`(NFR1.1~NFR1.5, NFR1.9), `logical-components.md`, `construction/u1-walking-skeleton/functional-design/functional-spec.md`(W1).

| 요구 | 설계 |
|---|---|
| NFR1.1 시작 3초 | 출처들을 동시에 읽는다(`Promise.all`, 출처마다 10초 제한). 출처 안에서는 파일 읽기를 동시에 최대 2개로 묶고(reliability-design.md), 스레드 풀은 16이다. 스냅샷을 만든 뒤 바로 `listen`. 시작 때 화면 빌드나 타입 검사를 하지 않는다(빌드는 `npm run build`) |
| NFR1.2 첫 화면 3초 | 빌드된 정적 파일을 `@fastify/static`으로 내준다. 파일 이름에 해시를 붙이고 `Cache-Control: max-age=31536000, immutable`, `index.html`만 `no-cache`. 첫 화면 데이터는 `/intents?page=1` 한 번 + `/orgs` 한 번 |
| NFR1.3 전환 1초 | 트리 선택은 그 범위의 목록 요청 하나(`/intents?orgKey=…`). 응답은 스냅샷에서 미리 만든 색인(키 → 인텐트 목록, 정렬된 상태)으로 바로 잘라 준다. 화면은 응답이 오기 전에 이전 목록을 흐리게 보여 주고 1초 안에 바꾼다 |
| NFR1.4 API 200ms | 스냅샷을 만들 때 색인을 한 번 만든다: `orgKey → 프로젝트`, `projectKey → 팀`, 그리고 BR4.6 순서로 정렬한 인텐트 배열을 네 수준(전체, `orgKey`별, `projectKey`별, `spaceKey`별)으로. 거르기가 여럿이면 가장 좁은 수준의 배열을 골라 나머지 조건으로 거른다(순서 유지). `meta.page.total`은 거른 배열의 길이, 쪽은 그 배열을 자른 것. 요청 처리에 파일 읽기는 없다 |
| NFR1.5 인텐트 100개 2초 | 위의 동시 읽기. 시험은 임시 폴더에 합성 워크스페이스(인텐트 100개)를 만들어 `readSources()` 시간을 잰다 |
| NFR1.9 `npm start` 전체 | `npm run build`는 `dist/`의 빌드 표식(소스 파일 해시)이 같으면 건너뛴다. 시간은 정보용으로 출력 |

```text
readSources(sources):
  results = all(sources.map(s => withTimeout(10s, readOne(s, limit = 2))))
  // 제한 뒤에는 새 읽기를 시작하지 않고, 늦게 끝난 읽기는 버림
  return buildSnapshot(results)  // 색인을 여기서 한 번 만듦
```

캐시는 스냅샷 자체다. 시작 뒤 바뀌지 않으므로 무효화 규칙이 필요 없다(U2에서 바꿔 끼우기가 더해짐).

## Assumptions & Open Questions

None.
