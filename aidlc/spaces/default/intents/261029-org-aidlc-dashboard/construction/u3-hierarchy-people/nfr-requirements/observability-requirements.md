# 관측 요구 — U3 계층과 사람

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR6), `construction/u3-hierarchy-people/functional-design/rules.md`(BR16.7, BR18), U1·U2 `observability-requirements.md`(그대로 유효), `security-requirements.md`(NFR2.17).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.29 | 조직 지정·매핑표 저장마다 info 한 줄: `event`(`org-assignment-saved` / `org-assignment-removed` / `people-mapping-saved`), 모드, 수(지정 수, 사람 수, 클론 연결 수). 프로젝트 키·이름·이메일·cloneId는 넣지 않는다(NFR2.17) | 시험: 로그 줄 형식과 개인 정보 없음 |
| NFR6.30 | 합계 검사 실패(BR16.7)는 error 한 줄 `directory-invariant-failed`(전체 수와 합계 수만) | 시험: 일부러 어긋난 입력 |
| NFR6.31 | 미확인 클론 수와 그중 봇 수를 `/api/v1/people` 응답과 사람 화면 머리에 보인다 | 통합 시험 |
| NFR6.32 | 409(동시 저장·모드 전환 중)과 400(검사 실패)은 U1 오류 로그 규칙대로 debug 한 줄만 남기고, 화면은 사람이 읽는 문장으로 보인다 | 시험 |

## Assumptions & Open Questions

None.
