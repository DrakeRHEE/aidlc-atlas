# 확장 요구사항 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/`, performance-requirements(NFR1.211~1.212), `inception/requirements-analysis/requirements.md`(NFR1 시연 규모).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.216 | 규모: 프로젝트 2,000개 × 플러그인 열 50개에서 한도를 지킨다 — 순수 접기는 NFR1.212, 실제 U6를 끼운 첫 요청은 NFR1.218이 맡는다. **fixture 교정(검토 M-1)**: `tests/u6-governance/fixtures/synth-governance.ts`는 U6용 **원시 스냅샷** 생성기라 U8 가짜 문을 채우는 데 쓸 수 없다 — 순수 시험은 `AidlcAdoptionSummary`를 직접 만들고, 실제 U6 경로는 그 스냅샷 생성기로 올린다 | NFR1.212·NFR1.218의 두 시험 |
| NFR1.217 | 줄 수 상한: 줄은 조직 수 × 그 조직이 쓰는 플러그인 수(+ 판정 가능 0인 조직은 열 목록 길이)로 묶인다 — 전체 조합보다 작다(Q2 A). 응답에 쪽수는 없고(C39), 2,000×50에서 응답 크기는 **4MB 이하**(U16 perf와 같은 상한 — 검토 m-6) | server 시험(쓰지 않는 쌍이 응답에 없음 + 응답 바이트 ≤ 4MB) |

## Assumptions & Open Questions

- 없음.
