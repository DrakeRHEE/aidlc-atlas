# 빌드와 시험 요약 (지어낸 데모 기록)

## 빌드 상태

빌드 성공. 시험 42개 통과.

## Target Verification Matrix

목표 4개(상위 NFR) + 팀 목표 2개. 모두 지어낸 데모 값이다.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | `inception/requirements-analysis/requirements.md` | 주문 1만 건 내보내기 3초 이하 | 2.1초 | `tests/export/perf.test.ts` 통과 | build-and-test | Met |
| NFR2 | `inception/requirements-analysis/requirements.md` | CSV 파일의 쉼표·따옴표 \| 줄바꿈 이스케이프 | 줄바꿈 한 경우 빠짐 | `tests/export/escape.test.ts` 1개 실패 | build-and-test | Not Met |
| NFR3 | `inception/requirements-analysis/requirements.md` | 화면 읽기 프로그램으로 내보내기 단추 읽힘 | 확인하지 않음 | 수동 점검 일정 없음 | build-and-test | Unverified |
| NFR4 | `inception/requirements-analysis/requirements.md` | 다국어 파일 이름 | 이번 범위에 다국어 없음 | 해당 없음 | build-and-test | N/A |
| T-TEAM-COV80 | team.md Testing Posture | 줄 커버리지 80% 이상 | 86% | coverage 요약 | build-and-test | Met |
| T-CI | team.md Way of Working | 커밋 전 검사 통과 | 통과 | 로컬 검사 기록 | build-and-test | Met |

## 알려진 한계

줄바꿈 이스케이프는 다음 Bolt에서 고친다.
