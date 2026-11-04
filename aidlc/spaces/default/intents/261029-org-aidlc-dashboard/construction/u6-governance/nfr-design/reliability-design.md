# 신뢰성 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`reliability-requirements.md(NFR6.48~NFR6.53, NFR8.6, NFR10.8, NFR11.8, NFR9.13, NFR7.14, NFR7.15), `logical-components.md`, U3·U5 `reliability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR6.48 동시 저장 | 자체 잠금을 두지 않는다. U2 `updateSection(section, change)`가 구역별 큐(`createSectionStore`의 `enqueue`)로 읽기-바꾸기-쓰기를 한 번에 하나씩 하므로, U3 `mapping-store.save`처럼 `change` 안에서 지금 `updatedAt`과 baseUpdatedAt을 비교하고 다르면 `HttpError(409, 'CONFLICT', { reason: 'stale-catalog' })`를 던진다(던지면 아무것도 쓰지 않고 큐는 다음 작업으로 이어짐). 순서: (1) 모드 전환 확인을 큐에 들어가기 전에 — `settings.getSettings().dataMode !== store.get().dataMode`이면 409 mode-switching(U3 `ensureNotSwitching`과 같은 식을 U6 안에 둠, U3 파일은 고치지 않음), (2) `validate`, (3) `updateSection`. 시험: 409 뒤 다음 저장이 정상 성공 |
| NFR6.49 깨진 파일 | `readParsedSection(section, parse, fallback)`의 `parse`는 느슨하게 쓴다: 최상위가 `{ entries: 배열 }`이 아니면만 null(그때 U2가 구역 파일을 개명하고 fallback = 빈 카탈로그를 돌려주며, 깨짐 신호는 `settings.recovered()`의 `{ section: 'catalog'·'catalog-demo', movedTo }` — 화면은 U2 상단 표시의 '복구한 설정' 안내로 보임), 배열이면 항목마다 `validate`를 걸어 실패 항목만 빼고 `droppedEntries`를 센다(구역은 개명하지 않음). 저장소 데모 기본 파일(`demo/plugin-catalog.json`)이 깨지면 빈 카탈로그 + `meta.demoBaseBroken`(U3 `demoBroken`과 같은 방식) |
| NFR6.50 결정성 | `representative.ts`: 워크스페이스를 (kind 순위 local·demo=0, git-hosting=1, sourceId)로 정렬해 첫 것. 이름 비교는 코드 단위 |
| NFR6.51 캐시 | 열쇠 `${snapshotId}|${catalogUpdatedAt ?? 'base'}|${mode}`, mode는 스냅샷의 dataMode(읽는 구역과 같은 것). 판정 만들기는 진행 중 `Promise` 한 칸으로 공유해 동시 첫 요청이 두 번 만들지 않는다. 저장 성공 뒤 새 updatedAt으로 다음 요청에 새 판정. 스냅샷 맞추기는 U5와 같은 반복 |
| NFR6.52 고정 입력 | `tests/u6-governance/fixtures/workspaces.ts`가 시험 안 임시 폴더에 워크스페이스를 만든다(settings.json 모양 여럿, 깨진 JSON, harness.json, installed_plugins.json 있음·없음, 표식 이력은 isomorphic-git 커밋으로, 클론 둘, Kiro 폴더, 문서 색인). 저장소에 넣는 고정 파일은 없다(값은 지어낸 것) |
| NFR6.53 다른 단위 | BR52.1·C10·C11 변경은 더하기만. U2·U3 시험을 그대로 돌린다 |
| NFR8.6 시간대 | 시각 비교는 `Date.parse`(UTC). 화면은 `Intl.DateTimeFormat`(이 컴퓨터) |
| NFR10.8 빈 상태 | 화면 문구 목록(요구 문서) + 칸은 U4 `use-load` 오류 상태와 같은 방식으로 '불러오지 못함' |
| NFR11.8 경계 | logical-components.md 경계 규칙의 ESLint 블록 + `lint-boundaries.test.ts`(U5 방식) |
| NFR9.13 커버리지 | `vitest.config.ts`: `server`·`web`·`memory`(·`git`: 표식 이력 시험이 isomorphic-git을 쓰면 `server`에서 임시 저장소로 충분) include에 `tests/u6-governance/**`, `thresholds`에 `'src/server/u6-governance/rules/**': { lines: 95 }` |
| NFR7.14 접근성 | 끝-끝 시험이 플러그인·사내 문서 화면을 라이트·다크에서 axe로 검사(심각·중대 0). 상태 칸은 `aria-hidden` 아이콘 + 글자. 확인 불가 이유는 `ExpandableSection`(키보드). 폼은 Cloudscape `FormField`(`errorText`가 `aria-describedby`로 연결). 삭제는 Cloudscape `Modal`(포커스 가둠), 닫힐 때 `ref`로 [삭제] 버튼에 포커스 |
| NFR7.15 문구 | `messages.ts` ko·en, 키 같음 시험 |

## U6 조립 옵션

`createU6({ store, settings, directory, logger, env, appRoot })` — `store`: 스냅샷 저장소(snapshotId·dataMode·HarnessRecord·documents), `settings`: U2 `AppSettings`(`readParsedSection`·`updateSection`·`getSettings`·`listSources`·`recovered`), `directory`: U3 C11(`listProjects`, `listIntents`), `env`: 토큰 변수 값을 찾을 환경(`secretValues`), `appRoot`: 데모 카탈로그 파일 위치. U5 `createU5`와 같은 모양으로 `main.ts`에서 한 줄 등록.

## Assumptions & Open Questions

None.
