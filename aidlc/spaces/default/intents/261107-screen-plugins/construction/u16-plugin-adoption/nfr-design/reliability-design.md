# 신뢰성 설계 — U16 플러그인 카탈로그·적용 현황

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.161~NFR6.163), `functional-design/`(BR125.2·BR126.1).

- 판정 총함수: `adoption/judge.ts`는 전 입력에서 표의 한 값(예외 없음) — 경계 입력 시험(pluginSelection 4상태 × 도장 유무 × 카탈로그 항목 0/1/2, **`snapshot.pluginFolders` 필드 자체가 없는 경우 포함** — 선택 필드 `?`, 검토 m-3).
- 실패 격리: 폴더·도장·그래프 실패는 FD 표대로 그 범위만(읽기 문제 집계). 탭 요청 실패는 탭 안 알림 + 다시 시도.
- 숫자 일치(NFR6.163): C33 페이지·C34 요약·FR9 칸이 같은 슬롯 분리 필드(지연 메모 — M-1)를 읽음 — 세 경로 값 일치 시험은 `tests/u16-plugin-adoption/server/adoption-agreement.test.ts`(검토 m-5, 파일명 변경 시 코드 요약에 기록) + 409 재시도는 기존 Governance 규칙 재사용.

## Assumptions & Open Questions

- 없음.
