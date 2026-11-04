# 신뢰성 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/reliability-requirements.md`(NFR6.23~NFR6.28, NFR7.5~NFR7.8, NFR8.3, NFR9.7, NFR9.8, NFR10.5, NFR11.3, NFR11.4), `construction/u3-hierarchy-people/functional-design/rules.md`(BR16, BR18, BR21, BR24), `logical-components.md`, U1·U2 `nfr-design/reliability-design.md`.

## U1에서 이어받는 것

| 요구 | U3에서 |
|---|---|
| NFR11.1 해석 한 곳 | repos.json 해석도 `record-reader/` 안(NFR11.4). U1 ESLint 경계 규칙이 그대로 막는다 |

## U3 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR6.23 낡은 캐시 없음 | U3은 모드별로 **지정·매핑표 거울**(메모리 사본 + 버전 정수)을 둔다. 처음 쓸 때 `readParsedSection`으로 채우고, 그 뒤에는 `updateSection`이 돌려준 저장된 값으로만 바꾸며 **같은 동기 단계에서** 버전을 1 올린다(저장이 실패하면 거울·버전 그대로). 캐시 열쇠는 (snapshotId, 지정 버전) / (snapshotId, 매핑표 버전). 처리기 순서는 고정: (1) 스냅샷과 거울(값 + 버전)을 한 번에 동기로 집는다 → (2) 그 열쇠로 캐시 조회 → (3) 없으면 집은 값으로 `buildDirectory`/`resolvePeople`(둘 다 **동기 순수 함수**, 중간에 await 없음)를 돌려 같은 열쇠로 넣는다. 그래서 만드는 도중 저장이 끝나도 낡은 값이 새 열쇠로 들어가지 않는다. 모드가 바뀌면 스냅샷도 바뀌므로 함께 무효. 시험: GET 처리 도중(가짜 지연) PUT이 끝난 뒤 다음 GET이 새 값 |
| NFR6.24 깨진 구역 | U3 구역은 이 단위가 더하는 U2 창구 `readParsedSection(name, parse, defaults)`(= `SectionStore.read`)로 읽는다. `parse`가 `null`이면 U2가 `.broken-<시각>.json`으로 이름을 바꾸고 기본값(빈 지정 / 빈 매핑표)을 주며 `recovered()`에 올린다(→ `/settings`의 `recoveredSections`). 화면은 U2 복구 알림을 그대로 쓴다. 날것 `readSection`은 U3에서 쓰지 않는다 |
| NFR6.25 데모 매핑표 깨짐 | 시작 때가 아니라 데모 모드에서 처음 쓸 때 읽고 결과를 메모리에 둔다(파일은 저장소의 고정 파일). JSON·모양이 틀리면 빈 매핑표 + `/people` 응답 `meta.demoMappingBroken = true` + 읽지 못한 기록 1(U2 `unreadableLines`에 더하지 않고 U3 상태에 둠, 사람 화면에 알림) |
| NFR6.26 409 두 경우·동시 지정 | 매핑표 PUT: `updateSection('people-mapping…', parse, defaults, change)`의 `change` 안에서 저장된 `updatedAt`과 `baseUpdatedAt`을 비교하고 다르면 `HttpError(409, 'CONFLICT')`를 던진다(`SectionStore.update`는 `change`가 던지면 쓰지 않음). 모드 전환 중: 처리기 맨 앞에서 `settings.dataMode !== snapshot.dataMode`면 409. 조직 지정·되돌리기: `updateSection` 한 번으로 "그 프로젝트 줄만 바꾸기/지우기"를 하므로 서로 다른 프로젝트의 동시 요청이 둘 다 남는다(U2 구역 큐가 한 줄로 세움). 되돌리기에서 줄이 없으면 `change`가 `HttpError(404)`를 던진다 |
| NFR6.27 없는 프로젝트의 지정 | 계층 만들기는 스냅샷에 있는 프로젝트만 지정을 조회하고, 저장 파일에서 지우는 경로는 DELETE뿐이다. `GET /org-assignments`가 `inSnapshot`을 붙여 준다 |
| NFR6.28 합계 | `buildDirectory` 끝에서 `sum(org.intentCount) === intents.length`, `sum(org.projectCount) === projects.length`를 확인한다. 다르면 `directory-invariant-failed` error 한 줄(NFR6.30)을 남기고 결과는 그대로 돌려준다. 단위 시험은 무작위 조합(조직 0~20, 미분류, 지정, 이름 겹침)을 수백 번 만들어 확인한다(시드 고정) |
| NFR8.3 기간 거르기 | 계층을 만들 때 인텐트마다 `startedLocalDate = 이 컴퓨터 시간대의 YYYY-MM-DD`를 미리 계산해 둔다(`Intl.DateTimeFormat('en-CA', { timeZone: 시스템 })`). from/to는 글자 비교 |
| NFR10.5 빈 상태 | 화면마다 빈 상태 문구를 문구 묶음에 두고 Cloudscape `Box`로 보인다. 오류(`Alert type=error`)와 다른 구성 요소 |
| NFR11.3 C2 넘겨받기·숫자 자리 | U1 `routes.ts`에서 C2 처리기를 지우고 U3 `routes.ts`로 옮긴다. 시험이 U1 등록의 경로 목록에 C2 경로가 없는지 본다. `NumberSlot`은 앱 틀 등록에서 그 id의 구성 요소를 찾고, 없으면 `null`(자리 없음). 표의 열은 `slotColumns(ids)`가 등록된 것만 돌려준다 |
| NFR11.4 경계 | `record-reader/repos-json.ts`. ESLint 규칙에 변경 없음(이미 record-reader 밖 해석 금지) |
| NFR9.7 기존 시험 | 경로가 바뀌는 시험(U1 `skeleton.spec.ts`, U2 `ingestion.spec.ts`, U1 화면 시험 중 첫 화면 가정)은 `goto('/')` → `goto('/explore')` 등 경로만 바꾼다. 리뷰에서 바뀐 시험의 `expect` 수가 줄지 않았는지 본다 |
| NFR9.8 계약 모양 | `src/shared/contracts/hierarchy.ts`·`people.ts`의 타입마다 `REQUIRED_FIELDS` 상수를 함께 두고, 통합 시험이 응답의 각 항목에 그 필드가 있는지 본다 |
| NFR7.5 트리 키보드·axe | U1 `ExplorerTree`는 Cloudscape `TreeView`를 쓰고, 트리 역할·펼침 상태·화살표 이동·펼치기/접기는 `TreeView`가 이미 처리한다. U3은 역할이나 tabindex를 다시 얹지 않는다. BR23.1과의 차이만 메운다: (a) 고르기(Enter·Space)는 U1처럼 항목 안의 `Link`가 받는다(Enter는 링크 기본 동작, Space는 `Link`의 `onFollow`를 부르는 작은 `onKeyDown`), (b) Home·End는 `TreeView`가 지원하는지 끝-끝 시험으로 먼저 확인하고, 없으면 트리를 감싼 요소의 `onKeyDown`이 첫·마지막 보이는 항목의 링크로 포커스를 옮긴다. 키 매핑 표(BR23.1의 키 7개 × 기대 동작)를 끝-끝 시험 하나로 확인한다. 끝-끝 시험이 U3 화면 여섯 개를 라이트·다크로 axe 검사 |
| NFR7.6 검색 combobox | Cloudscape `Autosuggest`(combobox·listbox 형태, 화살표·Enter·Esc 내장). `filteringType="manual"`, `value`·`options`는 화면이 제어, 자체 200ms 기다림(`onLoadItems`는 쓰지 않음), `statusType`(loading / finished / error), `empty`("검색 결과가 없습니다"), `enteredTextLabel`. 종류별 묶음은 `options`의 그룹으로. 화면 시험: 이메일로만 맞는 사람 결과가 보임 |
| NFR7.7 글자로 보이기 | 근거·조직 출처는 `StatusIndicator`가 아니라 글자(`Badge` 안 글자 + 문구)로 보인다 |
| NFR7.8 en 문구 | U3 문구 키 `u3.*`를 ko·en 함께 정의하고, 시험이 두 묶음의 키 집합이 같은지 본다 |

## Assumptions & Open Questions

None.
