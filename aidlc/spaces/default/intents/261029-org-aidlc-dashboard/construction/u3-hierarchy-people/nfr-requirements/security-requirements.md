# 보안 요구 — U3 계층과 사람

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR3, NFR4, NFR5), `construction/u3-hierarchy-people/functional-design/rules.md`(BR16.3, BR16.8, BR17.1, BR18.6, BR18.8, BR22.1), `inception/contract-design/contract-summary.md`(C4, C10, C16), U1·U2 `security-requirements.md`(NFR2.1~NFR2.15, NFR3.1~NFR3.2, NFR4.1~NFR4.2, NFR5.1~NFR5.4, 그대로 유효).

## 위협 모델 (U3가 더하는 것)

| 위협 | 경로 | 대응 |
|---|---|---|
| 사람 이름·이메일(개인 정보)이 밖으로 나가거나 로그에 남음 | 로그, 오류 문장, 저장소 커밋 | NFR2.17, NFR3.3 |
| 기록에서 온 조직·사람 이름이나 검색어로 화면에 스크립트 실행 | 이름에 `<script>`, 검색어 | NFR2.18 |
| 검색어로 서버를 멈춤(정규식 폭주) | 검색어를 정규식으로 씀 | NFR2.19 |
| 다른 웹 페이지가 조직 지정·매핑표를 몰래 바꿈 | 사이트 간 PUT·DELETE | NFR2.20 (U1 NFR2.3) |
| 큰 요청이나 깨진 매핑표로 저장 파일 오염 | `PUT /people/mapping` | NFR2.16 |
| repos.json으로 밖의 파일을 읽거나 Git 명령 실행 | 저장소 이름에 `..`, `.git/config`의 명령 | NFR2.21 |
| 데모 매핑표에 실제 사람 정보가 들어감 | `demo/people-mapping.json` | NFR4.3 |
| 데모에서 고친 매핑이 실제 데이터에 섞임 | 모드별 구역 | NFR3.4 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR2.16 | `PUT /api/v1/people/mapping`·`/org-assignments`는 BR18.6·BR16.3대로 검사한 뒤에만 저장한다. 매핑표 요청 본문은 2MB, 그 밖의 U3 요청은 64KB를 넘으면 413이고 저장하지 않는다. 거르기 query 값(orgKey, projectKey, spaceKey, scope, harness)과 경로 변수(projectKey, spaceKey 등, 디코딩 뒤)는 4096자 이하(U1의 `maxParamLength` 20000 안), from/to는 `YYYY-MM-DD`, page는 1~10000의 정수. 넘으면 400 | 시험: 각 거부 사유, 2MB 초과 → 413 + 파일 그대로, 200자 projectKey로 조회·지정·되돌리기 성공 |
| NFR2.17 | 사람 이름·이메일은 이 컴퓨터의 기록과 앱 전용 데이터 폴더에서만 나오고, 앱은 그것을 밖으로 보내지 않는다(나가는 연결은 U2 Git 동기화뿐). 로그에는 이름·이메일·cloneId를 쓰지 않고 수만 쓴다(NFR6.29). 요청 기록(debug 포함, U1 NFR6.4)은 U3 경로의 query 문자열(`/search`의 q 포함)을 남기지 않고 메서드·경로 틀(예: `/api/v1/search`)·상태·걸린 시간만 남긴다. 400 응답과 오류 로그는 틀린 값을 되풀이하지 않고 `details.field` 경로만 쓴다 | 시험: 시험 이메일을 q로 검색, 잘못된 매핑표 저장(400), 낡은 baseUpdatedAt(409), 매핑표 저장·사람 연결을 `ATLAS_LOG_LEVEL=debug`로 한 뒤 로그 전체에서 시험 이름·이메일 0건, 400 응답 본문에 틀린 이메일 값 없음 |
| NFR2.18 | 조직·프로젝트·팀·인텐트·사람 이름, 이메일, 근거 글자, 검색어는 React 글자 자식으로만 그린다(U1 BR5.5). `dangerouslySetInnerHTML` 금지 규칙 유지 | 화면 시험: `<script>`·`<img onerror>`가 든 이름이 글자로 보이고 실행되지 않음 |
| NFR2.19 | 검색은 정규화한 글자의 부분 일치(`includes`)만 쓰고, 입력으로 정규식을 만들지 않는다. q는 200자 이하 | 시험: `(a+)+$` 같은 입력도 200ms 안 응답 |
| NFR2.20 | 상태를 바꾸는 U3 경로(`PUT`·`DELETE /org-assignments`, `PUT`·`DELETE /people/mapping`)는 같은 출처(Origin)에서만 된다 | 시험: 다른 Origin·Origin 없음 → 403 |
| NFR2.21 | repos.json 읽기는 U1의 경로 안전(경로 조각 하나, 실제 경로가 루트 안)과 Git 미실행(`.git/config`를 글자로 읽음)을 따르고, 주소의 사용자 정보는 읽는 즉시 지운다. 크기 상한: repos.json 1MB·항목 1,000개, 하위 저장소 `.git/config` 256KB. 넘으면 그 파일을 `unreadable-file`로 센다. JSONC 주석 제거는 정규식 없이 한 번 훑는 선형 구현이고, 닫히지 않은 `/*`나 글자열은 깨진 파일로 본다 | 시험: `name: "../x"` 항목은 빠지고 `unsafe-path`, `core.fsmonitor` 명령이 실행되지 않음, 토큰이 든 url의 사용자 정보 제거, 1MB 초과·항목 1,001개 → `unreadable-file`, 닫히지 않은 `/*` → `unreadable-file`, 5MB짜리 주석 파일도 100ms 안에 판정 |
| NFR2.22 | 사람 정보를 담은 응답(`/people`, `/people/mapping`, `/search`)은 `Cache-Control: no-store`를 붙인다 | 시험: 응답 머리글 |
| NFR3.3 | 실제 모드의 조직 지정·매핑표는 앱 전용 데이터 폴더에만 있다(권한 600, 원자적 쓰기, U2 NFR3.1·NFR3.2). 저장소 안에 실제 매핑표를 두지 않는다 (AC2.9.3, AC2.9.4) | 시험: 저장 위치 = `ATLAS_DATA_DIR` 아래, 쓰기 도중 실패해도 이전 파일 그대로 |
| NFR3.4 | 데모 모드에서 저장한 지정·매핑표는 데모 구역에만 쓰고 실제 구역은 바뀌지 않는다(BR16.8) | 시험: 데모 저장 전후 실제 구역 파일 해시 같음 |
| NFR4.3 | `demo/people-mapping.json`에는 지어낸 이름과 `example.com` 이메일만 있다(U1 NFR4.1 시험 범위에 이 파일을 넣음) | 시험 |
| NFR5.5 | repos.json과 하위 저장소의 `.git/config`는 읽기만 한다 | 시험: 읽기 전후 파일 해시 같음 |

## Assumptions & Open Questions

None.
