# 관찰 요구 — U8 보고와 분석

> 입력: `inception/requirements-analysis/requirements.md`(NFR2 로그에 비밀 없음), `construction/u8-reports-analytics/functional-design/rules.md`(BR61~BR68), U1~U7 `observability-requirements.md`(pino 한 줄 JSON, 사람 이름·경로·key 넣지 않음, 그대로 유효).
>
> 로컬 앱이라 경보·대시보드는 없다. 관찰은 서버 로그(pino)와 화면의 오류 알림이다.

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.69 | 계산 로그: 요청마다 debug `report-built` 한 줄 `{ event, kind(summary·bottleneck·quality·org-comparison·rule-spread), ms, intents, cached }`. 500ms를 넘으면 같은 내용을 info `report-slow`로 | 시험: pino 메모리 스트림 |
| NFR6.70 | 로그에 넣지 않는 것: from·to·timeZone 값, 조직·프로젝트·스페이스 이름과 key, 학습 규칙 글, 사람 이름. 400은 warn `report-invalid-input { field }`만, 409는 info `report-retry-exhausted { kind }` (U5~U7과 같은 방식) | 시험: 로그 키 목록 고정 비교(U4 privacy-log 방식) |
| NFR6.71 | 화면: 내보내기 실패는 오류 알림 + 브라우저 콘솔 error 한 줄(형식·오류 이름만, 내용 없음). 성공은 낭독 알림 '내려받았습니다: <파일 이름>' | 화면 시험 |

## Assumptions & Open Questions

None.
