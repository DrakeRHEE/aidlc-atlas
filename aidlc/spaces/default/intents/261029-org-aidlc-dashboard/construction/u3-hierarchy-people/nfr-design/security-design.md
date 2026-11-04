# 보안 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/security-requirements.md`(NFR2.16~NFR2.22, NFR3.3, NFR3.4, NFR4.3, NFR5.5), `construction/u3-hierarchy-people/functional-design/rules.md`(BR16.3, BR16.8, BR17.1, BR18.6, BR18.8, BR22.1), `logical-components.md`, U1·U2 `nfr-design/security-design.md`.

## U1·U2에서 이어받는 것

| 요구 | U3에서 |
|---|---|
| NFR2.1 바인딩 | 그대로 `127.0.0.1`. U3은 바인딩 설정을 더하지 않는다 |
| NFR2.3 Origin 검사 | U1 `onRequest` 훅이 U3의 PUT·DELETE에도 걸린다(NFR2.20) |
| NFR2.15 로컬 Git 이력 한도 | U3은 Git을 읽지 않는다. 최초 작성자는 U2가 스냅샷에 넣은 값만 쓴다 |
| NFR3.1·NFR3.2 권한·원자적 쓰기 | U3 구역도 U2 `updateSection`(이 단위가 더하는 U2 창구, 내부는 같은 600·tmp → fsync → rename)으로만 쓴다(NFR3.3, logical-components.md) |
| NFR4.1·NFR4.2 데모 데이터·저장소 밖 | U1 데모 검사 시험이 `demo/people-mapping.json`까지 훑는다(NFR4.3). 실제 구역은 저장소 밖 데이터 폴더뿐 |
| NFR5.1·NFR5.4 읽기 전용·safe-fs 루트 | repos.json과 하위 `.git/config`는 워크스페이스 루트로 만든 `createSafeFs`로만 읽는다(NFR5.5) |
| NFR6.4 요청 로그 | 아래 NFR2.17 설계로 U3 경로의 로그 모양을 좁힌다 |

## U3 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR2.16 입력 검사·크기 | 경로별 Fastify `bodyLimit`: `PUT /people/mapping` 2MB, 그 밖의 U3 PUT 64KB(넘으면 Fastify가 413, 저장 전). JSON 스키마: 거르기 query 값 `maxLength: 4096`, `/search`의 `q`는 따로 `minLength: 1`, `maxLength: 200`(처리기가 앞뒤 공백을 지운 뒤 비었으면 400), `from`/`to` `pattern: ^\d{4}-\d{2}-\d{2}$`, `page` 정수 1~10000. 경로 변수는 디코딩 뒤 4096자 검사(U1 `maxParamLength` 20000 안). 매핑표·지정의 의미 검사(BR18.6·BR16.3)는 스키마 뒤 순수 함수 `validateMapping`·`validateAssignment`가 하고 `{ field, reason }` 하나를 돌려준다. 처리기는 그것을 U1 오류 처리기와 같은 모양 `details.fields: [{ field, reason }]`으로 400을 만든다(스키마 실패와 의미 실패가 같은 모양) |
| NFR2.17 개인 정보·로그 | (1) U3 경로의 요청 로그(U1 `onResponse` debug 줄)에는 `req.url` 대신 경로 틀 `req.routeOptions.url`(예: `/api/v1/projects/:projectKey`)을 쓴다. 그래서 query(q 포함)와 경로 변수(프로젝트 키에 든 로컬 경로)가 남지 않는다. U1 경로는 U1 규칙 그대로(이미 query를 뺌). (2) 400 응답 `message`는 U1 `errors.ts`의 고정 문장("요청 값이 올바르지 않습니다.")이고 `details.fields`는 `{ field, reason }`만 — 틀린 값을 되풀이하지 않는다(`reason`은 `'format'`·`'duplicate'`·`'unknown-person'` 같은 고정 낱말). 409도 고정 문장. (3) U3 로그 줄(NFR6.29~NFR6.32)은 수만 담는다 — 이것이 주된 방어다. (4) 보조로 `src/server/log.ts`(U1 파일)의 `REDACT_PATHS`에 `*.email`, `*.emails`, `*.displayName`, `*.cloneId`를 더한다. pino redact는 정해진 깊이만 가리므로 보조일 뿐이다. (5) 요청 로그·500 줄은 공용 훅(`src/server/http/app.ts`)에서 남으므로, 이 훅 두 곳의 `path: pathOf(req.url)`을 **모든 경로**에서 `route: req.routeOptions.url ?? '(unmatched)'`로 바꾼다(U3로 넘어오는 C2 경로의 프로젝트 키 = 로컬 경로도 남지 않음). 500 줄의 `err.message`는 처리기가 던지는 고정 문장만 쓰고, 알 수 없는 오류는 `err.name`만 남긴다 |
| NFR2.18 글자로만 그리기 | U3 화면 구성 요소는 이름·이메일·근거·검색어를 JSX 글자 자식이나 Cloudscape의 글자 속성으로만 넘긴다. Cloudscape `Autosuggest`의 `options[].label`·`description`도 글자다. `react/no-danger` 오류 규칙 유지. 시험 자료에 `<script>alert(1)</script>`와 `<img src=x onerror=alert(1)>` 이름을 넣는다 |
| NFR2.19 검색 | 계층을 만들 때 대상마다 `normalized = nfkcLower(text)`를 미리 만들어 두고, 검색은 `normalized.includes(nfkcLower(q))`만 쓴다. `RegExp` 생성 없음. 린트 규칙으로 `src/server/u3-hierarchy-people/`에서 `new RegExp(`를 막는다 |
| NFR2.20 상태 변경 | U1 Origin 훅. 시험이 네 경로 각각에 다른 Origin·Origin 없음 → 403 |
| NFR2.21 repos.json | `readRepoBundle(fs, root)`: `stat` 크기 > 1MB면 `unreadable-file`. 내용을 한 번 훑는 상태 기계(`code` / `string` / `escape` / `line-comment` / `block-comment`)로 주석을 공백으로 바꾸며, 끝에서 `string`·`block-comment` 상태면 깨진 파일. `JSON.parse` 뒤 모양 검사, `repos.length > 1000`이면 깨진 파일. 항목마다 `name`을 U1 `isSafeSegment`로 검사하고, 주소는 `url` 또는 `readInsideRoot(<root>/<name>/.git/config)`(256KB 상한, U1 `remote.ts`의 origin 해석 재사용). 사용자 정보는 U1 `stripUserInfo`로 즉시 제거 |
| NFR2.22 캐시 금지 | `/people`, `/people/mapping`, `/search` 처리기가 `Cache-Control: no-store`를 붙인다(U1 보안 머리글 훅 뒤에 덮어씀) |
| NFR3.3 저장 위치 | U3 구역 이름은 C10 표대로이고 파일은 `<데이터 폴더>/<구역>.json`(U2 규칙). 저장소 안 경로는 U2 BR6.2가 시작 때 막는다 |
| NFR3.4 모드별 구역 | `sectionFor(kind, snapshotMode)`: real → `org-assignments`/`people-mapping`, demo → `*-demo`. 모드는 스냅샷의 `dataMode`로 정하고, 설정 모드와 다르면 PUT·DELETE 처리기가 저장 전에 409 |
| NFR4.3 데모 매핑표 | 지어낸 이름과 `example.com` 이메일만. U1 데모 검사 시험의 대상 목록에 `demo/people-mapping.json`을 더한다 |
| NFR5.5 읽기 전용 | repos.json 읽기는 `createSafeFs`(읽기 함수만)를 쓴다. 시험: 읽기 전후 해시 |

## 데이터 흐름

```mermaid
flowchart LR
  REC[(워크스페이스 기록)] -->|읽기 전용 safe-fs| RR[record-reader: repos.json]
  RR --> SNAP[스냅샷]
  SNAP --> DIR[계층 만들기]
  SNAP --> PPL[사람 연결]
  STORE[(데이터 폴더: 지정·매핑표 600)] --> DIR
  STORE --> PPL
  DEMO[(demo/people-mapping.json)] -->|데모 모드만| PPL
  DIR --> API[U3 API: 경로 틀만 로그, no-store]
  PPL --> API
  API -->|글자로만| UI[화면]
```

<!-- Text fallback: 워크스페이스 기록은 읽기 전용 safe-fs로 record-reader가 읽어 스냅샷에 넣는다. 계층 만들기와 사람 연결은 스냅샷과 데이터 폴더의 지정·매핑표(권한 600)를 쓰고, 데모 모드에서는 저장소의 데모 매핑표도 쓴다. U3 API는 경로 틀만 로그에 남기고 사람 정보 응답에 no-store를 붙이며, 화면은 모든 이름을 글자로만 그린다. -->

## Assumptions & Open Questions

None.
