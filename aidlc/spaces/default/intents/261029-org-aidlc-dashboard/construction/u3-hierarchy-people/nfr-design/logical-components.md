# 논리 구성 요소 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, 다른 요구 문서), `construction/u3-hierarchy-people/functional-design/functional-spec.md`(W11~W16), `inception/domain-design/components.md`(OrgDirectory, PeopleResolver, WebUI), `inception/contract-design/contract-summary.md`(C2, C4, C10, C11, C13).
>
> U1·U2의 구성 요소(HTTP 경계, 스냅샷, 다시 읽기 관리, 앱 설정 저장, 기록 읽기, 로그, 앱 틀)는 그대로 쓰고 아래를 더한다.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| repos.json 읽기 | `src/server/record-reader/repos-json.ts` | RecordReader | JSONC 선형 주석 제거, 크기·항목 상한, 저장소별 주소(url 또는 `.git/config` origin), `WorkspaceRecord.repositories` 채우기 | 출처 하나(깨지면 그 파일만 `unreadable-file`) |
| 계층 만들기 | `src/server/u3-hierarchy-people/directory/build.ts` (U1 `org-directory/build.ts`를 옮겨 넓힘) | OrgDirectory | W11: 정규화, 자동 조직, 지정 반영, 관리자 조직, 이름 구분, 합계 검사, 색인 | 요청 하나. 합계 불일치는 로그만 |
| 조직 지정 저장 | `src/server/u3-hierarchy-people/directory/assignments.ts` | OrgDirectory | 모드별 구역 읽기·쓰기, BR16.3 검사, slug, 이름 우선순위 | 저장 하나(이전 값 유지) |
| 사람 연결 | `src/server/u3-hierarchy-people/people/resolve.ts` | PeopleResolver | W12: 매핑표 → Git 작성자 → 미확인, 봇, 근거, 묶기 제안 | 요청 하나 |
| 매핑표 저장 | `src/server/u3-hierarchy-people/people/mapping-store.ts` | PeopleResolver | 모드별 구역, 데모 매핑표 얹기, BR18.6 검사, baseUpdatedAt 비교 | 저장 하나(이전 값 유지) |
| 결과 캐시 | `src/server/u3-hierarchy-people/cache.ts` | OrgDirectory, PeopleResolver | 열쇠 (snapshotId, 지정 버전, 매핑표 버전), 계층·연결 결과 하나씩 | 없음(버리고 다시 계산) |
| 조회 창구 (C11) | `src/server/u3-hierarchy-people/directory.ts` | OrgDirectory, PeopleResolver | `intentContext`, `listIntents`, `resolveClone`, `person` 내보내기 | 호출 하나 |
| U3 API | `src/server/u3-hierarchy-people/routes.ts` | WebUI(서버) | C2 전체(U1에서 넘겨받음), C4, `/intents/facets`, 모드 전환 중 409, `no-store` | 요청 하나 |
| U3 화면 | `src/web/u3-hierarchy-people/` | WebUI | 대시보드, 조직 탐색(U1 트리 옮겨 넓힘), 프로젝트·팀 상세, 인텐트 목록 거르기, 상단 검색, 사람, 조직 지정, 숫자 자리(`slots.tsx`) | 화면 하나 |
| 데모 매핑표 | `demo/people-mapping.json` | DemoDataset | 지어낸 사람과 데모 클론 연결 | 깨지면 빈 표 |

## 경계 규칙

- 기록 파일 해석(repos.json 포함)은 `record-reader/` 안에만. U3 서버 코드는 스냅샷만 본다(NFR11.4).
- 저장은 U2 `app-settings`를 통해서만. 쓰기용 fs import 금지(U2 린트 규칙 그대로). 지금 `AppSettings`는 날것 읽기(`readSection`)와 통째 쓰기(`writeSection`)만 내보내고, 둘은 따로 큐에 들어가 "읽고-고쳐-쓰기"가 원자적이지 않으며 깨진 파일을 복구하지 않는다. 그래서 **U2 변경 하나**를 U3 코드 생성에 넣는다: `AppSettings`에 `readParsedSection<T>(name, parse, defaults)`(= `SectionStore.read`: 검사, 깨지면 이름 바꾸고 기본값, `recovered()`에 오름)와 `updateSection<T>(name, parse, defaults, change)`(= `SectionStore.update`: 구역 큐 안 읽고-고쳐-쓰기, `change`가 던지면 쓰지 않음)를 더한다. `OWN_SECTIONS`(settings, sources) 보호는 두 함수에도 건다. U2 시험에 두 함수 시험을 더한다. U3은 이 두 함수만 쓴다
- 공용 HTTP 훅 변경 하나(`src/server/http/app.ts`, U1 파일): 요청 로그와 500 줄의 `path`를 모든 경로에서 `req.routeOptions.url ?? '(unmatched)'`(경로 틀)로 바꾼다(security-design.md NFR2.17). U1 시험의 로그 기대값을 함께 고친다
- `vitest.config.ts`: `server`·`web` 프로젝트 include에 `tests/u3-hierarchy-people/server/**/*.test.ts`(memory 폴더 제외)·`tests/u3-hierarchy-people/web/**/*.test.tsx`(기존 패턴과 같게), `memory` 프로젝트 include에 `tests/u3-hierarchy-people/server/memory/**`를 더한다. `playwright.config.ts`는 `testDir: tests/e2e` 그대로라 `tests/e2e/u3-hierarchy-people/`가 자동으로 들어간다
- U1의 `src/server/u1-walking-skeleton/routes.ts`와 `src/server/org-directory/`에서 C2 경로·계층 코드를 U3 폴더로 옮긴다. U1 폴더에는 `/health`와 데모 출처만 남는다(BR24.1, NFR11.3). ESLint로 `org-directory/` 경로 import를 막아 옮김이 끝났음을 확인한다.
- U4~U8은 `u3-hierarchy-people/directory.ts`(C11)만 import한다. 다른 U3 내부 파일 import는 ESLint `no-restricted-imports`로 막는다.
- 숫자 자리는 `src/web/u3-hierarchy-people/slots.tsx`의 `<NumberSlot id="..."/>`로만 만든다. 채우는 단위는 자기 `register.ts`에 `slots: { 'dashboard.card.cost': Component }`를 둔다(C13).

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 구역 `org-assignments`(-demo), `people-mapping`(-demo) | U3 | U3만 | `updateSection`(U2 구역 큐 안 읽고-고쳐-쓰기), 처음 읽기는 `readParsedSection` |
| 지정·매핑표 거울 | U3 | 계층 만들기, 사람 연결 | 모드별 메모리 사본 + 버전. `updateSection`이 돌려준 값으로만 바꿈(reliability-design.md NFR6.23) |
| 스냅샷 | U2 reread | U3 | 읽기만 |
| 결과 캐시 | U3 | U3 + C11 호출자 | 단일 프로세스 메모리, 얼린 객체 |
| 앱 틀 숫자 자리 | U3 (C13) | U4·U5·U6 | 등록 파일 |

## Assumptions & Open Questions

None.
