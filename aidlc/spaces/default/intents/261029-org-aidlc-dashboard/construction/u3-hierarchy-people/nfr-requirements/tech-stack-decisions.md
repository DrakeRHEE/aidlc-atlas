# 기술 스택 결정 — U3 계층과 사람

> 입력: U1 `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`(앱 전체 스택: TypeScript, Node.js `>=22`, Fastify, React + Vite + Cloudscape, Vitest, Playwright, ESLint + Prettier, npm), U2 `construction/u2-ingestion/nfr-requirements/tech-stack-decisions.md`(isomorphic-git, 자체 HTTP 클라이언트, 앱 설정 저장), `construction/u3-hierarchy-people/functional-design/`(rules.md, functional-spec.md), 이 단계의 다른 요구 문서.
>
> 앱 전체 스택은 U1·U2 그대로다. U3은 **새 실행 의존을 더하지 않는다.** 아래는 U3 안에서 정하는 도구 선택이다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| repos.json(JSONC) 해석 | `record-reader` 안의 작은 주석 제거 함수(글자열 안의 `//`·`/*`는 건드리지 않음) + `JSON.parse` | 파일이 작고 형식이 단순함. 실행 의존을 늘리지 않음(U2 NFR2.6 audit 범위 유지) | `jsonc-parser` 패키지: 기능은 많지만 의존 하나가 늘어남 |
| 검색·거르기 | 메모리 색인(계층을 만들 때 정규화한 글자 배열을 만들어 둠) + `includes` 부분 일치 | 설계 한계 규모(인텐트 2,000)에서 선형 탐색이 200ms보다 훨씬 빠름. 정규식을 쓰지 않아 NFR2.19 | 검색 라이브러리(fuse.js 등): 흐린 일치는 요구에 없고 의존이 늘어남 |
| 글자 정규화 | `String.prototype.normalize('NFKC')` + `toLocaleLowerCase('und')` | 한글·전각 문자를 같은 규칙으로 비교(BR16.3 slug, BR18.7, BR22.1) | — |
| id 만들기 | `crypto.randomUUID()` (매핑표 사람 `p-` + 앞 12자리) | Node·브라우저 표준 | — |
| 캐시 | 단위 안 `Map` 하나: 열쇠 = (snapshotId, 지정 버전, 매핑표 버전) | 다시 계산 조건이 셋뿐(NFR6.23). 스냅샷을 바꿔 끼우면 이전 열쇠는 버림 | 범용 캐시 라이브러리 |
| 화면 구성 요소 | Cloudscape `Cards`/`Container`(대시보드 카드), `Table` + `Pagination`(목록), `Select`·`DateRangePicker`(거르기), `Autosuggest`(상단 검색, combobox 접근성 형태 NFR7.6), `Modal`(조직 바꾸기), `Popover`(근거 글자) | U1 결정(Cloudscape) 그대로. 접근성 형태가 이미 갖춰짐 | 직접 만든 combobox: 접근성 시험 부담 |
| 조직 탐색 트리 | U1의 직접 만든 트리를 넓혀 roving tabindex와 화살표 키 처리(BR23.1, WAI-ARIA tree 형태) | U1 트리가 이미 있고, Cloudscape 버전에 따라 트리 구성 요소가 없을 수 있음 | 새 트리 라이브러리 |
| 계약 모양 시험 | `src/shared/contracts/`의 타입 + 필수 필드 목록 상수로 응답 검사(NFR9.8) | 런타임 스키마 라이브러리를 더하지 않음 | zod 등 |
| 시험 | Vitest(서버·화면), Playwright + axe(끝-끝), 합성 기록은 U2 `tests/u2-ingestion/fixtures/synth.ts`를 넓혀 씀 | U1·U2와 같은 도구 | — |

## 경계 규칙 (U1·U2에 더함)

- repos.json 해석은 `src/server/record-reader/` 안에만(NFR11.4). OrgDirectory는 스냅샷의 `repositories`만 본다.
- 조직 지정·매핑표 저장은 U2 `app-settings`의 `readSection`/`writeSection`만 쓴다(쓰기용 fs 금지 규칙 그대로).
- 다른 단위는 계층·사람을 C11 창구(`src/server/u3-hierarchy-people/directory.ts`가 내보내는 함수)로만 묻는다.

## 명령

U1의 명령(`npm start`, `npm run verify` 등)은 그대로다. 이 단위만의 시험은 `npx vitest run tests/u3-hierarchy-people`과 `npx playwright test tests/e2e/u3-hierarchy-people`로 돈다(코드 생성 단계에서 확정).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR9.9 | U3은 실행 의존을 더하지 않는다. 개발 의존을 더하면 `npm run audit` 높음 이상 0을 유지한다 | `package.json` 비교, `npm run audit` |

## Assumptions & Open Questions

None.
