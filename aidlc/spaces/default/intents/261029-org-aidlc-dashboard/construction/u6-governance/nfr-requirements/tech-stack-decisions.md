# 기술 스택 결정 — U6 거버넌스

> 입력: U1 `tech-stack-decisions.md`(앱 전체 스택), U2~U5 `tech-stack-decisions.md`, `construction/u6-governance/functional-design/`(rules.md BR44, BR46, BR48), 이 단계의 다른 요구 문서.
>
> 앱 전체 스택은 그대로이고 **새 의존은 없다**. 정할 것이 기존 스택 안의 선택뿐이라 이 단계의 질문 파일은 두지 않았다.

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| 카탈로그 저장 | U2 C10 `readParsedSection`·`updateSection`(구역 `catalog`, `catalog-demo`) + 프로세스 안 Promise 사슬 잠금(구역마다 하나) | 원자적 쓰기는 U2가 이미 함. 잠금은 단일 프로세스라 메모리 잠금으로 충분 | 파일 잠금(proper-lockfile 등): 새 의존, 단일 프로세스에 과함. 데이터베이스(SQLite): 새 의존·과함 |
| 항목 ID | `node:crypto` `randomBytes`로 'cat-' + 소문자·숫자 12자 | 충돌 확률이 무시할 만하고 사람이 읽을 수 있음 | 이름을 ID로: 이름을 고치면 열이 바뀜 |
| 버전 비교 | 직접 만든 순수 함수(점 조각 숫자 비교, BR48.2) | 규칙이 단순하고 비교하지 않는 경우를 정확히 정해야 함 | `semver` 패키지: 새 의존, `2.11`(두 조각)을 거절해 규칙과 다름 |
| 화면 | Cloudscape `Tabs`(카탈로그·적용 현황·버전), `Table`(+ `Pagination` 50행, `TextFilter`), `Form`·`FormField`·`Input`·`Checkbox`·`Textarea`, `Modal`(삭제 확인), `ExpandableSection`(확인 불가 이유), `Badge`(버전) | U1 결정 안의 구성 요소, 접근성 기본 제공 | 직접 만든 표: 키보드·스크린 리더 직접 다뤄야 함 |
| 쓰기 보호 | U1 전역 Origin 훅(`http/app.ts`, 그대로), 라우트마다 `bodyLimit: MAX_SMALL_BODY_BYTES`(U3 상수), `app-settings/secret-guard.ts`의 `secretValues` 재사용 | 같은 규칙을 한 곳에서 | 새로 만들기: 규칙이 둘이 됨 |

## 경계 규칙 (U1~U5에 더함)

- 판정 규칙은 `src/server/u6-governance/rules/`에만, 카탈로그 저장은 `src/server/u6-governance/catalog/`에만. 라우트·등록은 `src/server/u6-governance/`.
- `src/server/u6-governance/**`에서 `child_process`, 쓰기 fs(`writeFile` 등) import 금지(쓰기는 U2 C10 창구로만, NFR5.8), 런타임 정규식(`new RegExp`) 금지(NFR2.34).
- 기록 읽기 넓히기(BR52.1)는 `src/server/record-reader/extras.ts`와 `types.ts`만 더하기로 고친다. C11 `listProjects()`는 U3 `directory.ts`에 더한다(U4 `peopleView`와 같은 방식).
- 다른 단위는 `src/server/u6-governance/index.ts`만 import한다.

## Assumptions & Open Questions

None.
