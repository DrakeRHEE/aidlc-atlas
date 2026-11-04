# 확장 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`scalability-requirements.md(NFR1.57~NFR1.59), `performance-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.57 설계 한계 규모 | 판정은 프로젝트 × 항목 × 하니스에 비례(최대 200,000), 한 번만. 응답은 쪽 하나(50행) + 상세는 칸마다 따로. 합성 스냅샷 `tests/u6-governance/fixtures/synth-governance.ts`(시드 고정, 파일 없이 코드로) |
| NFR1.58 메모리 30MB | 상태·이유 코드 `Uint8Array` 두 개(각 200,000바이트) + 보조 Map(대부분 빈 값) + 문서 색인. 캐시 한 칸(강한 참조), 열쇠가 바뀌면 교체. 시험은 WeakRef로 이전 칸이 풀리는지만 본다 |
| NFR1.59 파일 2MB | BR44.1 상한(제어 글자 거절, ASCII 링크·ID)으로 항목당 최대 약 3.6KB. 시험은 모든 칸 한글 최대 500개 |

## Assumptions & Open Questions

None.
