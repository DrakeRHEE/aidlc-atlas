# 빌드와 시험 요약 (지어낸 데모 기록)

## 빌드 상태

빌드 성공. 시험 31개 통과.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | `inception/requirements-analysis/requirements.md` | 하루치 사용량 1분 안에 집계 | 38초 | `tests/rollup/daily.test.ts` 통과 | build-and-test | Met |
| NFR2 | `inception/requirements-analysis/requirements.md` | 같은 사건 두 번 세지 않음 | 중복 0건 | `tests/ingest/dedupe.test.ts` 통과 | build-and-test | Met |
| NFR3 | `inception/requirements-analysis/requirements.md` | 실패한 묶음은 다음 실행에서 다시 읽음 | 다시 읽음 | `tests/ingest/reader.test.ts` 통과 | build-and-test | Met |
| T-TEAM-COV80 | team.md Testing Posture | 줄 커버리지 80% 이상 | 91% | coverage 요약 | build-and-test | Met |

## 알려진 한계

주간 경고 규칙(AC2.3.1)은 코드 생성 기록에 없다.
