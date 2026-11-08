# 보안 요구사항 — U20 추적 사슬 트리

> 입력: 이 단위의 `functional-design/`(BR123~BR124), `inception/requirements-analysis/requirements.md`(NFR2·NFR4·NFR5·NFR11), project.md Forbidden.
>
> 새 파일 읽기 없음(판정 입력은 이미 읽는 추적 파일 목록), 새 라우트 없음(기존 두 응답의 선택 필드 추가).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.201 | 읽기 표면 불변: 새 파일·새 경로를 읽지 않는다. 판정은 이미 읽은 `files[].relativePath`의 경로 비교뿐(입력 글자를 실행·경로 조립에 쓰지 않음). **경로 술어는 95% 대상인 `trace-state.ts` 안에 둔다**(index.ts가 아님 — 검토 m2): 적대적 경로 입력(상대 경로 장난, 대소문자, 비슷한 접두 경로, unit 없음)을 그 파일의 시험이 직접 가른다 | 판정 순수 함수 시험(적대 경로 포함) |
| NFR2.202 | 화면 글자: 대기 문구는 i18n 사전 값(ko·en)이고 기록 원문이 아니다. 기록에서 온 글자는 React 글자 자식만(기존 규칙) | ESLint `react/no-danger`(기존), 웹 시험 |
| NFR4.201 | 샘플 데이터 불변(demo/ 무변경). `not-yet` 사례는 기존 샘플(`261020-refund-automation`)로 확인 | 저장소 검사 시험 그대로 |
| NFR5.201 | 조회 전용: 쓰기 없음. 펼침 선택 상태는 화면 상태뿐(주소·storage 없음) | 웹 시험(storage `setItem` 증가 0) |
| NFR11.201 | 경계: 판정은 `src/server/u9-traceability/trace-state.ts`(새, `chain/` 밖), 응답 조립은 `routes.ts`·`index.ts`, 화면은 `src/web/u9-traceability/`. `chain/**` 무변경 | **`git diff --stat f93d2d2 -- src/server/u9-traceability/chain`이 비어 있음**(단위 시작 커밋 기준 — 검토 m6, 코드 요약 기록), ESLint 경계 |

## Assumptions & Open Questions

- [assumption] traceState는 파생 값이라 개인정보·원문 노출 표면이 아니다.
