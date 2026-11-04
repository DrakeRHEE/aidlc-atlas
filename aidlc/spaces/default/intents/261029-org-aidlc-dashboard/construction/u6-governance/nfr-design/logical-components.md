# 논리 구성 요소 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, 다른 요구 문서), `construction/u6-governance/functional-design/functional-spec.md`(W26~W29), `inception/domain-design/components.md`(GovernanceCatalog, WebUI), `inception/contract-design/contract-summary.md`(C7과 U6 더함, C9, C10, C11, C13), 지금 코드(`src/server/record-reader/extras.ts`, `src/server/app-settings/{index,secret-guard}.ts`, `src/server/u3-hierarchy-people/directory.ts`, `src/server/http/app.ts` Origin 훅, `src/shared/contracts/people.ts` `MAX_SMALL_BODY_BYTES`, `src/web/u3-hierarchy-people/slots.tsx`).
>
> U1~U5 구성 요소는 그대로 쓰고 아래를 더한다. 다른 단위 파일 변경은 설계에서 정한 것만: U2 `record-reader/{extras,types}.ts`(BR52.1, 더하기만), U2 `app-settings`의 구역 목록에 `catalog-demo`(C10), U3 `directory.ts`에 C11 `listProjects()`(더하기만), 설정 파일(`eslint.config.js`, `vitest.config.ts`), `src/server/main.ts` 등록 한 줄. `.prettierignore`는 이미 `demo/`를 빼므로 고치지 않는다.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 기록 읽기 넓히기 | `src/server/record-reader/{extras,types}.ts` (U2 파일) | RecordReader | `disabledPlugins`(enabledPlugins의 false 키), enabledPlugins 모양 오류 ReadIssue | 출처 하나(U2 그대로) |
| 계층 프로젝트 목록 | `src/server/u3-hierarchy-people/directory.ts` (U3 파일, C11 더함) | OrgDirectory | `listProjects()` → projectKey, 표시 이름, orgKey, 조직 이름, sources { sourceId, kind } | 요청 하나 |
| 카탈로그 검사 | `src/server/u6-governance/catalog/validate.ts` | GovernanceCatalog | BR44.1(상한, ASCII, 제어 글자, http(s), 사용자 정보, 알려진 하니스 키, 겹침, 토큰), 읽을 때 다시 검사(BR44.2) | 없음(계산만) |
| 카탈로그 저장 | `src/server/u6-governance/catalog/store.ts`, `catalog/demo.ts` | GovernanceCatalog | 모드별 구역(`catalog`, `catalog-demo`), 데모 기본(`demo/plugin-catalog.json`), 모드별 거울(값 + updatedAt, 시작·저장 성공 때만 교체), U2 `updateSection`의 구역별 큐 + `change` 안 baseUpdatedAt 비교(자체 잠금 없음) | 구역 하나(쓰기 실패 → 이전 값 유지) |
| 판정 규칙 | `src/server/u6-governance/rules/{representative,match,status,versions,documents}.ts` | GovernanceCatalog | BR46.0 대표 클론, BR45.1 맞추기, BR46.1~BR46.3 상태·이유·이 컴퓨터, BR48·BR49 버전, BR50 문서 — 순수 함수 | 요청 하나 |
| 판정 캐시 + 창구 | `src/server/u6-governance/index.ts` | GovernanceCatalog | 열쇠 (snapshotId, 카탈로그 updatedAt, 모드) 한 칸: 상태 코드 `Uint8Array`, 버전·문서 색인. 스냅샷 맞추기(U4·U5와 같은 다시 확인, 5번 넘으면 409 READ_IN_PROGRESS). 로그 줄. 다른 단위용 입구 함수 | 요청 하나 |
| U6 API | `src/server/u6-governance/routes.ts`, `register.ts` | WebUI(서버) | C7 경로 + `/plugin-status/cell`, `/versions/summary`, 스키마·`bodyLimit`·400/404/409 모양 | 요청 하나 |
| 플러그인 화면 | `src/web/u6-governance/PluginsPage.tsx`(`/plugins`, 메뉴 "플러그인") + `CatalogTab.tsx`, `CatalogForm.tsx`, `DeleteConfirm.tsx`, `StatusTab.tsx`, `StatusCell.tsx`, `VersionsTab.tsx` | WebUI | 탭 셋(주소 `?tab=`), 적용 현황 50행 쪽 나눔(서버 page), 칸 펼치기 → `/plugin-status/cell` | 화면 하나 |
| 사내 문서 화면 | `src/web/u6-governance/DocumentsPage.tsx`(`/documents`, 메뉴 "사내 문서") | WebUI | BR50.3 | 화면 하나 |
| 칸 | `src/web/u6-governance/slots/GovernanceSlots.tsx` + `register.ts` | WebUI | C13 넷: project.summary.pluginsEnabled, project.summary.versions, intent.detail.version, intent.detail.documents | 칸 하나('불러오지 못함') |
| 화면 글자·형식 | `src/web/u6-governance/{messages,api,paths,format}.ts` | WebUI | `u6.*` ko·en, 상태 아이콘·글자, 주소 인코딩 | 없음 |
| 데모 조각 | `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, `demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json` | — | 지어낸 값(functional-spec.md 6절) | 없음 |

## 경계 규칙

- 판정은 `rules/`에만, 저장은 `catalog/`에만(NFR11.8). ESLint: 앞 단위 U1~U5 서버 폴더와 `src/web/**`는 U6 서버 파일을 아예 import하지 못한다(`u6Whole`, U1·U2·U3 블록과 U4·U5 블록에 각각 다시 적음), 뒤 단위 U7·U8은 `src/server/u6-governance/index.ts`만(`u6Internals`). `register.ts`는 `main.ts`만(단위 폴더 밖). `lint-boundaries.test.ts`로 U4·U5 → U6 import 실패, U7 가상 파일 → index.ts 통과를 확인.
- `src/server/u6-governance/**`: `child_process`·쓰기 fs·네트워크 import 금지, 런타임 RegExp 금지, `rules/**`에 시계 읽기 금지(시각은 인자로). 평면 설정이라 U1~U5 제한 목록을 다시 적는다.
- 쓰기는 U2 C10 창구(`updateSection`)로만. 워크스페이스 파일은 읽기만(스냅샷).
- 칸은 C13 등록으로만. U3·U4 화면 파일은 고치지 않는다.

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 카탈로그 구역 `catalog`, `catalog-demo` | U6 (C10) | U6 | U2 `updateSection` 큐 + `change` 안 비교 |
| 판정 캐시 | U6 | U6 API, 뒤의 U7·U8 | 한 칸, 열쇠 셋 |
| HarnessRecord·SpaceRecord.documents | U2 (C9) | U6 | 읽기만 |
| C11 `listProjects()` | U3 | U6(뒤에 U5·U8도 쓸 수 있음) | 읽기만 |
| 숫자 자리 넷 | U3 (C13) | U6이 채움 | 등록 파일 |

## Assumptions & Open Questions

None.
