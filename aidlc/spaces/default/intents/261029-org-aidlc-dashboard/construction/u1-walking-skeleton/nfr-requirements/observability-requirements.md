# 관측 요구 — U1 걷는 뼈대

> 입력: `inception/requirements-analysis/requirements.md`(NFR2 비밀 값 미기록, NFR6 견고성), `inception/contract-design/contract-summary.md`(C1 `/health`, `/status`), `reliability-requirements.md`.

로컬 단일 사용자 앱이라 지표 수집 서버·경보·추적 도구는 두지 않는다. 사용자가 터미널과 화면에서 무슨 일이 일어났는지 알 수 있으면 된다.

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.3 | 시작할 때 터미널에 한 줄씩 남긴다: 읽은 출처마다 결과(정상 / 실패와 이유), 워크스페이스·스페이스·인텐트 수, 읽기 문제 수, 걸린 시간, 마지막에 접속 주소 | 시험: 시작 출력에 각 줄이 있음 |
| NFR6.4 | 로그 수준은 `ATLAS_LOG_LEVEL`(error, warn, info, debug; 기본 info)로 정한다. 요청 한 건마다의 기록은 debug에서만 남긴다 | 시험: 수준별 출력 |
| NFR6.5 | 로그에는 비밀 값과 기록 원문(질문·답변)을 남기지 않는다. 경로와 출처 이름, 키, 개수만 남긴다 (NFR2.4) | 시험: 로그에 시험 토큰이 없음 |
| NFR6.6 | 상태 확인: `GET /api/v1/health`는 앱이 떠 있으면 200과 앱 버전. `GET /api/v1/status`는 읽기 상태와 읽기 문제 수 (C1) | 통합 시험 |
| NFR6.7 | 처리하지 못한 오류는 터미널에 오류 수준으로 남기고, 화면에는 C1 오류 모양(`INTERNAL`)과 사람이 읽는 문장으로 보인다. 오류를 조용히 삼키지 않는다 | 시험: 일부러 오류를 낸 처리기가 500과 오류 로그 한 줄 |

## Assumptions & Open Questions

None.
