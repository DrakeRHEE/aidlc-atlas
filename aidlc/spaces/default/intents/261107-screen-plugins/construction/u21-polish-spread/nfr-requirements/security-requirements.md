# 보안 요구사항 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/`(BR131.3 — 기존 라우트 규칙, BR131.1 — 스냅샷 파생), `inception/requirements-analysis/requirements.md`(NFR2·NFR5·NFR11).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.211 | 입력 검사: `plugin-spread`는 기존 `/analytics/:kind` 검사를 그대로 받는다 — 모르는 종류 404, `from`·`to`가 하나라도 있으면 400 `INVALID_INPUT`, `timeZone`이 서버와 다르면 400. **선례 확인(검토 m-5)**: `src/server/u8-reports-analytics/calc/period.ts`의 `checkPeriodQuery`가 `takesPeriod`가 거짓인 종류에 대해 `from`·`to`가 하나라도 있으면 `{ok:false, field:'from'}`을 돌려준다(116~120행) — 규칙 확산·조직 비교가 이미 그렇게 거절하므로 새 규칙이 아니고 NFR7.211과 부딪히지 않는다. 새 질의 이름·새 본문·새 경로 모양은 없다 | 기존 라우트 시험 + 새 종류의 400·404 시험 |
| NFR2.212 | 출력 취급: 조직 이름·플러그인 이름은 React 글자 자식으로만 그린다(`dangerouslySetInnerHTML` 금지) | 웹 시험 + 기존 ESLint 규칙 |
| NFR2.213 | 로그에 조직·플러그인 이름을 더하지 않는다(U15·U16·U17 규칙 유지) | 코드 검토 + 기존 로그 시험 |
| NFR5.211 | 조회 전용: U21은 **새 파일을 읽지 않는다**(확산 입력은 C34 요약). 쓰기·설치·합성 경로 없음 | server 시험(요청 전후 샘플 플러그인·하니스 파일 SHA-256 동일) + 기존 child_process 금지 린트 |
| NFR11.211 | 경계: 확산 계산은 `src/server/u8-reports-analytics/` 안 **새 파일**(`calc/**` 밖 — `calc/**`의 소유자 목록을 건드리지 않기 위해), 화면은 `src/web/u8-reports-analytics/`, 폭 판정은 `src/web/app-shell/`. U8은 U6의 **문(index)만** 가져온다(`GovernanceDoor`에 메서드 추가) | 기존 ESLint 경계 규칙 + `lint-boundaries.test.ts`의 U8→U6 규칙 확인(추가 없이 범위만 확인) |

## Assumptions & Open Questions

- 없음.
