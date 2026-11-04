# 관찰 설계 — U8 보고와 분석

> 입력: `nfr-requirements/observability-requirements.md`(NFR6.69~NFR6.71), U1~U7 관찰 설계(pino 한 줄 JSON).

| 요구 | 설계 |
|---|---|
| NFR6.69 계산 로그 | 라우트 처리 끝에서 `logger.debug({ event: 'report-built', kind, ms, intents, cached })`, `ms > 500`이면 같은 키로 `logger.info({ event: 'report-slow', … })`. `ms`는 `performance.now()` 차이 |
| NFR6.70 넣지 않는 것 | 로그 객체는 위 키와 아래 둘만: 400 → `logger.warn({ event: 'report-invalid-input', field })`, 409 → `logger.info({ event: 'report-retry-exhausted', kind })`. 시험: pino 메모리 스트림의 모든 줄의 키 집합이 허용 목록 안(U4 privacy-log 시험 방식), from·to·timeZone 값과 조직 이름 글자가 로그에 없음 |
| NFR6.71 화면 | 내보내기 실패: `useNotices` 오류 + `console.error('u8-export-failed', format, error.name)`. 성공: LiveRegion '내려받았습니다: <파일 이름>' |

## Assumptions & Open Questions

None.
