# 확장 설계 — U16 플러그인 카탈로그·적용 현황

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.164~NFR1.165), performance-design 1절.

- 열 합집합 50(확정 규모)·200 두 케이스: 50열은 시간 한도까지(NFR1.162), 200열은 완료·정합만(시간 목표 없음 — 명시). **200은 U15 폴더 수 상한이지 플러그인 열 수 상한이 아니다**(폴더 200 × 폴더당 여러 플러그인이면 열은 더 많을 수 있음, 검토 m-3) — 200열 케이스는 '폴더 200 × 폴더당 1개'로 만든 대표 케이스다.
- 쪽수 50행/쪽(기존 페이지 코드 재사용). 셀 자세히는 1칸 요청.
- fixture 생성기는 `synth-governance.ts` 확장 — 선택 파라미터(`pluginFolders`·`pluginsPerFolder`·도장/선택 분포)는 기본값이 '없음'이라 기존 호출 불변(performance-design 1절, 검토 m-3).

## Assumptions & Open Questions

- 없음.
