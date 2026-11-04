# 확장성 설계 — U8 보고와 분석

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.68~NFR1.70), `performance-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.68 선형 | 모든 계산은 인텐트·실행·점을 한 번씩 훑는 반복 하나. 정렬은 결과 줄(단계 수, 조직 수, 묶음 수)에만. 품질 칸 찾기는 이진 검색. 시험: 합성 스냅샷 N과 2N의 시간 비 2.5배 이하 |
| NFR1.69 메모리 | 분석 캐시 최근 8개(`Map`), 스냅샷이 바뀌면 비움. 요약은 캐시 없음. 시험이 설계 한계 규모 응답 바이트를 잼(1MB 이하) |
| NFR1.70 그림 크기 | `render.ts`: 보고 영역 높이 × pixelRatio가 16,000px를 넘으면 PDF는 영역을 쪽 높이(A4 가로 비율) 단위로 잘라 쪽마다 `toCanvas`(CSS transform으로 위치 옮김) — 큰 캔버스를 한 번에 만들지 않음. PNG는 그 경우 그리지 않고 안내 문구 |

로컬 앱이라 서버 여러 대·자동 확장은 없다.

## Assumptions & Open Questions

None.
