# 관측 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/observability-requirements.md`(NFR6.29~NFR6.32), `security-design.md`(NFR2.17 로그 모양), U1·U2 `nfr-design/observability-design.md`(pino, `event` 필드).

U1 로거를 그대로 쓰고 아래 줄을 더한다. 모든 줄에 `event` 필드가 있고 이름·이메일·cloneId·프로젝트 키는 넣지 않는다(NFR2.17).

| 요구 | 로그·상태 설계 |
|---|---|
| NFR6.29 저장 줄 | `info { event: 'org-assignment-saved', mode, assignments }`, `info { event: 'org-assignment-removed', mode, assignments }`(남은 지정 수), `info { event: 'people-mapping-saved', mode, people, cloneLinks, botOverrides }` |
| NFR6.30 합계 실패 | `error { event: 'directory-invariant-failed', intents, intentSum, projects, projectSum }` |
| NFR6.31 미확인 수 | `/people` 응답 `meta.unresolvedClones`, `meta.unresolvedBots`. 사람 화면 머리에 "미확인 클론 N개(봇 M개)" |
| NFR6.32 400·409 | 처리기는 U1 오류 처리(4xx는 debug 한 줄)를 그대로 쓰되, 줄에는 경로 틀·상태·`details.fields[].field`만 남긴다(security-design.md NFR2.17). 화면은 409를 "다른 곳에서 바뀌었습니다 — [새로 고침]" / "모드 전환 중입니다"로, 400을 칸 오류로 보인다 |
| NFR6.4 요청 줄 (U1) | 공용 훅이 모든 경로에서 `path` 대신 `route`(경로 틀, 맞는 경로가 없으면 `(unmatched)`)를 남기도록 바꾼다(security-design.md NFR2.17 (5)). U1 시험의 기대값도 고친다 |

## 시험 방법

- 로거를 메모리 스트림으로 바꿔 `event`별 줄을 모은다(U1·U2와 같은 도우미).
- 개인 정보 시험(NFR2.17): `ATLAS_LOG_LEVEL=debug`에서 검색·저장·400·409를 거친 뒤 모든 줄을 시험 이름·이메일·cloneId로 검색해 0건.

## Assumptions & Open Questions

None.
