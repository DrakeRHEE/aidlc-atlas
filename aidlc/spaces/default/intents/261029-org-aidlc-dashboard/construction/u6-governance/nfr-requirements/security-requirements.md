# 보안 요구 — U6 거버넌스

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR3, NFR4, NFR5), `construction/u6-governance/functional-design/rules.md`(BR44.1~BR44.4, BR46.4, BR50.3, BR52.1), `inception/contract-design/contract-summary.md`(C7, C10), U1~U5 `security-requirements.md`(NFR2.1~NFR2.31, NFR5.1~NFR5.7, 그대로 유효).
>
> U6은 이 앱에서 **쓰기 API를 가진 단위**다(카탈로그). 쓰는 곳은 앱 데이터 폴더의 `catalog`·`catalog-demo` 구역뿐이다.

## 위협 모델 (U6이 더하는 것)

| 위협 | 경로 | 대응 |
|---|---|---|
| 다른 사이트가 사용자의 브라우저로 카탈로그를 바꿈(CSRF) | `POST`·`PUT`·`DELETE /catalog` | NFR2.32 |
| 큰 본문·많은 항목으로 서버를 멈추거나 디스크를 채움 | 쓰기 API | NFR2.33 |
| 카탈로그의 문서 링크·이름으로 스크립트 실행 또는 피싱 링크 | 카탈로그 표, 적용 현황 | NFR2.34 |
| 문서 제목·인텐트 이름·버전 글자 주입 | 사내 문서, 칸 | NFR2.34 |
| 카탈로그에 비밀 값(토큰)을 적음 | 카탈로그 설명·ID | NFR2.35 |
| 로그에 카탈로그 내용·설정 값·사람 정보 | 로그 | NFR2.36 |
| 앱이 저장소·하니스 설정을 바꿈 | 적용 현황 | NFR5.8 |
| 손으로 고친 카탈로그 파일의 나쁜 값 | 앱 데이터 폴더 | NFR2.34, NFR6.49 |
| 객체 키로 프로토타입 오염(`__proto__`) | 쓰기 본문 | NFR2.33 |
| 문서 링크에 든 사용자 정보 | docLink | NFR2.34 |
| 같은 데이터 폴더로 앱 두 개가 떠서 잠금이 무력 | 앱 데이터 폴더 | 범위 밖: 단일 프로세스 가정(U2 다시 읽기·U3 저장과 같음). 저장은 원자적이라 파일이 깨지지는 않고 뒤의 쓰기가 이김 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR2.32 | 쓰기 요청은 U1 전역 훅(`src/server/http/app.ts`, U1 NFR2.3)을 그대로 받는다: `GET`·`HEAD`가 아닌 요청은 `Origin`이 `http://127.0.0.1:<port>` 또는 `http://localhost:<port>`일 때만 통과, 없거나 다르면 403 FORBIDDEN_ORIGIN(Referer로 대신하지 않음). 본문은 `application/json`만(그 밖 415, C1 오류 모양). GET은 상태를 바꾸지 않는다 | 통합 시험: `POST`·`PUT`·`DELETE /catalog/{id}`·`DELETE /catalog?scope=demo-section` 각각에 다른 Origin·Origin 없음 → 403, form 본문 → 415, 같은 Origin → 성공 |
| NFR2.33 | U6 `POST`·`PUT` 라우트마다 `bodyLimit`에 U3의 `MAX_SMALL_BODY_BYTES`(64KB, 같은 상수 재사용)를 건다(넘으면 413, C1 오류 모양). 항목 500개 이하, 글자 상한(BR44.1). JSON 스키마 `additionalProperties: false`, `harnessAvailability`·`pluginIds`는 알려진 하니스 키만 `properties`로 적어(`__proto__` 같은 키는 스키마에서 버려짐) 결과 객체는 `Object.create(null)`로 만든다 | 통합 시험: 각 상한, 413·415가 `errorBody` 모양, `__proto__` 키가 저장·반영되지 않음 |
| NFR2.34 | 카탈로그 이름·도구·설명·플러그인 ID, 문서 제목, 인텐트 이름, 버전 글자, 이유 글자는 React 글자 자식으로만 그린다(U1 BR5.5, `react/no-danger` 유지). 문서 링크는 저장·읽기 때 모두 http(s)만 남기고 사용자 정보(`https://user:pass@…`)가 든 주소는 거절(400 docLink has-credentials)하며, 화면은 새 창 + `rel="noopener noreferrer"`. 이름 겹침 검사·버전 비교에 런타임 정규식을 쓰지 않는다(U3 NFR2.19, U4 NFR2.26과 같음, 린트로 금지). 주소에 싣는 key는 인코딩. 400·404 응답은 받은 값을 되풀이하지 않는다 | 화면 시험: `<img onerror>` 이름이 글자, `javascript:` 링크가 저장되지 않고 손으로 넣어도 링크가 되지 않음. 통합 시험: 400 본문에 입력값 없음 |
| NFR2.35 | 카탈로그 화면에 '비밀 값(토큰·비밀번호)을 적지 마세요' 안내를 둔다. 서버는 `src/server/app-settings/secret-guard.ts`의 `secretValues`(등록된 토큰 변수의 값 중 `MIN_SECRET_LENGTH` = 8자 이상)로 모든 글자 칸(name, tool, description, docLink, pluginIds 값)을 검사해, 들어 있으면 400 `{ field, reason: 'contains-token' }`(U3와 같음) | 통합 시험: 각 칸에 토큰 값 → 400, 응답·로그에 토큰 없음 |
| NFR2.36 | 로그에 카탈로그 내용, 설정 파일 값, 사람 이름·이메일, cloneId를 쓰지 않는다. U6 로그 줄은 수·시간·결과 코드만. 요청 로그는 U3 `route` 틀 | 시험: debug 수준에서 쓰기·조회 뒤 로그에 시험 값 0건 |
| NFR5.8 | U6 서버는 워크스페이스·하니스 설정 파일에 쓰지 않고 플러그인 설치·켜기 명령을 실행하지 않는다. 적용 현황 화면·API에 그런 버튼·경로가 없다(BR46.4, AC4.2.4) | 시험: 조회 전후 워크스페이스 파일 해시 같음, 화면에 설치·적용 버튼 0개. 린트: `src/server/u6-governance/**`에서 `child_process`·쓰기 fs 금지 |
| NFR3.5 | 카탈로그는 앱 데이터 폴더(저장소 밖)의 구역에 저장되어 앱을 다시 켜도 유지된다(AC4.1.1). 쓰기는 임시 파일 → 바꿔 끼움(U2 C10), 실패하면 이전 값 유지 | 시험: 저장 → 앱 다시 시작 → 그대로, 쓰기 실패 주입 → 이전 값 |
| NFR4.4 | 저장소에 넣는 U6 데이터(데모 카탈로그, 데모 설정·문서 색인 조각, 시험 고정 입력)는 지어낸 값만(사내 도구 이름은 일반 명사, 주소는 example.com) | 시험: 데모 검사(이메일·URL 허용 규칙)에 U6 데모 파일 포함 |

## Assumptions & Open Questions

None.
