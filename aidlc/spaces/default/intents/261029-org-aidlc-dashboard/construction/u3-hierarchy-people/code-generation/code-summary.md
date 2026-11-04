# 코드 요약 — U3 계층과 사람

> 입력: `code-generation-plan.md`(승인됨, 14단계), `unit-test-instructions.md`, 개발 에이전트 보고, 이 단계에서 다시 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| repos.json 읽기 | `src/server/record-reader/repos-json.ts`, `record-reader/{index,types}.ts` | 1MB·1,000개 상한, 상태 기계 JSONC 주석 제거, 이름 안전 검사, url 또는 하위 `.git/config` origin, 사용자 정보 제거, `WorkspaceRecord.repositories` |
| 계층 | `src/server/u3-hierarchy-people/directory/{base,build,query,text}.ts` | U1 계층 빌더를 `base.ts`로 옮김(`buildBaseDirectory`), `buildDirectory`(자동 조직·미분류 이유·지정 반영·관리자 조직·이름 구분·합계 검사), 거르기·facets·검색 순위, NFKC 정규화 |
| 조직 지정 | `directory/assignments.ts` | 모드별 구역, 거울 + 버전, `updateSection` 한 번, BR16.3 검사·slug·이름 우선순위 |
| 사람 | `people/{resolve,mapping-store}.ts` | 매핑표 → Git 작성자 → 미확인, 봇·botOverrides, 근거, 묶기 제안, 데모 매핑표 얹기, `baseUpdatedAt` 409 |
| 캐시·창구 | `cache.ts`, `directory.ts`(C11), `settings-port.ts`, `register.ts`, `routes.ts` | 캐시 칸 둘, C2 전체(U1에서 넘겨받음) + C4 + `/intents/facets`, bodyLimit, 모드 전환 409, `no-store`, `details.fields` 400, 저장 로그 줄 |
| 다른 단위 변경 | `src/server/app-settings/index.ts`, `src/server/http/app.ts`, `src/server/log.ts`, `src/server/u1-walking-skeleton/routes.ts`, `src/server/snapshot/*`, `src/server/main.ts` | U2 창구 `readParsedSection`·`updateSection`, 공용 로그 `route` 틀, redact 보조, U1 C2 경로 제거, `org-directory/` 삭제 |
| 공유 계약 | `src/shared/contracts/{people,hierarchy,common,index}.ts` | C2·C4 타입과 `HIERARCHY_REQUIRED_FIELDS`·`PEOPLE_REQUIRED_FIELDS` |
| 화면 | `src/web/u3-hierarchy-people/**`, 앱 틀·U1·U2 화면 일부 | 대시보드(`/`), 프로젝트·팀 상세, 인텐트 거르기, 상단 검색(Autosuggest manual), 사람, 조직 지정, 숫자 자리, ko·en 문구. U1 탐색은 `/explore` |
| 데모 | `demo/people-mapping.json` | 지어낸 사람 넷과 데모 클론 연결, 연결 없는 클론 둘 |
| 설정·문서 | `eslint.config.js`, `vitest.config.ts`, `README.md` | 경계 규칙(org-directory import 금지, U3 내부 import 제한, RegExp 금지), U3 include, 사용법 |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- U1 계층 빌더는 `directory/base.ts`로 옮겨 스냅샷이 계속 쓴다. U3 `buildDirectory(snapshot, assignments)`가 그 위에 지정·이름 구분·합계 검사를 더한다.
- C11 창구 함수는 Promise를 돌려준다(첫 거울 읽기가 비동기). 그 뒤 계산은 동기 순수 함수다.
- `DELETE /people/mapping`(데모만)은 U2에 구역 삭제 창구가 없어 데모 구역을 `updatedAt: null`인 빈 표로 써서 기본표로 돌린다. 200 + 데모 기본표를 돌려준다.
- 근거 문장은 서버가 C4대로 한국어 문자열로 주고, 화면은 구조화 필드(`basis`, `unknownReason`)로 ko·en 문장을 만든다.
- 트리 Home·End는 Cloudscape `TreeView`가 이미 처리해(소스·끝-끝 시험으로 확인) Space만 더했다. `/explore`는 U1 등록을 그대로 둔다.
- 서버 `isUiRoute`가 `%` 인코딩된 마지막 조각을 화면 경로로 본다(`/projects/<키>` 직접 열기·새로 고침이 404가 되지 않게).

## 계약에 더한 것 (코드 생성, 더하는 변경)

`CloneAttribution.projectName`·`unknownReason`, `PersonSummary.cloneCount`, `SearchHit.orgKey`·`projectKey`·`spaceKey`, `ProjectDetail.orgName`·`SpaceDetail.orgName`, 409 `details.reason`(`mode-switching` / `stale-mapping`), `/people/mapping`의 `meta.isDemoBase`. `WorkspaceRecord.repositories`는 `record-reader/types.ts`의 선택 필드로 두었다(계약 C9에는 이미 있음).

## 계획과 다른 점

1. 계층 코드는 `directory/build.ts` 하나가 아니라 `base.ts`(U1 동작) + `build.ts`(U3)로 나눴다. U1 `org-directory.test.ts`·`snapshot.test.ts`는 import 줄만 바꿨다.
2. U1·U2 시험에서 경로·필드 이름 외에 바꾼 것(expect 수는 줄이지 않음): U1 `routes.test.ts`가 U3 경로를 함께 등록하고, "모르는 query 무시" 시험은 status·scope가 실제 조건이 되어 모르는 이름으로 바꿨으며, 키 상한 2048 → 4096(NFR2.16)에 맞춰 거부 값을 4097로. U1 `http.test.ts`는 알 수 없는 500 오류가 이름만 남으므로 기대값을 `{ name }`로 바꾸고 확인 1개를 더함. U2 `routes.test.ts`·`perf.test.ts`는 C2 경로가 U3로 넘어가 U3 등록을 더함.
3. 앱 틀 추가 변경: 라우터 `:이름` 패턴, 메뉴 `order`, 등록 `slots`, `apiGet`/`apiFetch`의 선택 signal과 `ApiAbortedError`. U1 탐색 경로 맨 앞 "대시보드", [프로젝트 상세]·[팀 상세] 링크, 조직 이름 displayName. U2 안내 "목록으로" → `/explore`.
4. Step 2 확인용으로 빈 시험 대신 `server/fixtures.test.ts`(2개)를 만들었다.
5. 작업 규칙 위반(결과 영향 없음): 개발 에이전트가 import 두 줄을 `sed -i`로 고쳤고, verify 출력을 저장소 루트 `verify.log`에 잠시 썼다가 지웠다. 계획에 있는 `org-directory/` 삭제는 `rm`으로 했다.

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u3-hierarchy-people` | 파일 21개, 시험 122개 통과 |
| `npx vitest run tests/u3-hierarchy-people --coverage` | 시험 모두 통과, 줄 커버리지 65.49%로 전체 기준에서만 실패 — U3 시험만 돌려 U1·U2 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패 시험 아님) |
| `npm run verify` (이 단계에서 다시 실행) | 종료 코드 0 — Vitest 52개 파일 327개 통과(U1·U2 202 + U2 sections 3 + U3 122), 줄 커버리지 93.68%(기준 80%, 바꾸지 않음), Playwright 21개(U1·U2 13 + U3 8) 통과 |

쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Minor 6)

- 데모 매핑표 읽기: ENOENT 외의 읽기 실패(디렉터리, 권한)와 2MB 초과도 빈 표 + `demoBroken`으로 처리하고, 실패한 읽기를 캐시하지 않는다(`mapping-store.ts`). 시험 1개 추가.
- `PUT /org-assignments`: 조직 이름에 토큰 값이 들어 있으면 500 대신 400 `{ field: 'orgName', reason: 'contains-token' }`(`routes.ts`). 시험 1개 추가(응답에 토큰 없음 포함).
- 공용 500 로그: 알 수 없는 오류에 `err.code`가 있으면 함께 남긴다(`app.ts`). 스택은 U1 NFR6.7("스택 없음")에 따라 계속 남기지 않는다.
- 사람 화면: 저장 중이면 다시 저장하지 않아(`PeoplePage.tsx`) 두 번 누름의 거짓 409가 없다.
- 남김: `GET /people`의 `attributions` 쪽 나눔과 묶기 제안의 표시 이름(설계 한계 규모 성능 시험은 통과, 화면 개선은 U7 시연 다듬기에서 확인). 수정된 U1·U2 시험의 단언은 위 "계획과 다른 점" 2번 목록으로 기록한다(첫 커밋 전이라 diff 기준선이 없음).
- 다시 돌린 `npm run verify`: 종료 코드 0, Vitest 52개 파일 329개 통과, 줄 커버리지 93.69%, Playwright 21개 통과.

## Assumptions & Open Questions

None.
