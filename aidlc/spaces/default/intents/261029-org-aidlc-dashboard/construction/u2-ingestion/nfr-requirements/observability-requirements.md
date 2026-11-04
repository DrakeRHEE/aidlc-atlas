# 관측 요구 — U2 수집 완성

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR6), `construction/u2-ingestion/functional-design/rules.md`(BR11, BR12.3, BR13.1), U1 `observability-requirements.md`(NFR6.3~NFR6.7, 그대로 유효).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.16 | 다시 읽기마다 info 한 줄: 계기(trigger), 모드, 출처별 결과(정상·실패 이유·대기), 커서 재사용 파일 수·이어 읽은 파일 수·처음부터 읽은 파일 수, 읽지 못한 기록 수, 걸린 시간 | 시험: 로그 줄 형식 |
| NFR6.17 | Git 동기화마다 info 한 줄: sourceId, 호스트(경로·토큰 없이), 결과(clone·fetch·실패 이유), 받은 바이트, 걸린 시간 | 시험: 로그에 토큰·경로 없음 |
| NFR6.18 | `/api/v1/status`가 실제 읽기 상태(`state`, `lastStartedAt`, `lastSuccessAt`, `lastFailureAt`, `autoIntervalMinutes`, `unreadableLines`, `settingsDataMode`)를 준다 | 통합 시험 |
| NFR6.19 | 화면 상단에 마지막 읽기 시각, 읽지 못한 기록 수, 자동 읽기 실패, 전환 중·전환 실패가 글자로 보인다(BR13.1, BR7.3) | 끝-끝 시험 |
| NFR6.20 | 깨진 구역 파일 복구, 데이터 폴더 권한 좁히기, 출처 20개 초과는 warn 한 줄 | 시험 |

## Assumptions & Open Questions

None.
