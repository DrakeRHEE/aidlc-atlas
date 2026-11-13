# 보안 설계 — U32 u32-anomalies

> 입력: `nfr-requirements/security-requirements.md`(NFR2.321~2.327), `observability-requirements.md`(NFR2.328~2.330), `functional-design/functional-spec.md`(3절, 7절), `functional-design/rules.md`(BR325.1~325.2, BR327.1, BR328.1, "뒤 단위에 넘기는 제한"), `inception/contract-design/contract-summary.md`(C48, C59, C60), project.md Forbidden(실제 사내 데이터 커밋 금지, 기록 원문 바깥 전송 금지, 원문 로그 금지), 팀 관행(127.0.0.1, Host·Origin 검사, CSP 그대로, 경계는 ESLint). 실측·대조한 코드: `src/server/record-reader/{plugins.ts,extras.ts,safe-fs.ts}`, `src/server/u10-value-insights/routes.ts`(`closedQuery`), `eslint.config.js`(U23·U24 블록), `src/web/app-shell/LazyPlace.tsx`.

## 1. 통제 목록

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | deferred-backlog는 크기를 정해 놓고 읽는다. 경로는 고정 조각과 스페이스 이름(폴더 목록에서 온 값)으로만 만든다. `ctx.fs.openInside`(실제 경로가 출처 루트 안이어야 함, 루트 밖 링크는 `unsafe-path` 문제), `handle.stat()`, 크기가 65,536B를 넘으면 `too-large` 문제를 남긴다. 읽는 양은 min(size, limit+1)B이고, 더 길게 읽히면(stat 뒤 커진 파일) `too-large`다. 엄격한 UTF-8 해독이 실패하면 `unreadable-file` 문제다. `plugins.ts` `readLimitedJson`과 같은 순서다. 결과는 `cachedFile`로 둔다(`readSpaceRules`와 같음). 쓰기 함수는 가져오지 않는다 | `record-reader/extras.ts` `readSpaceDecisionRows` | NFR2.321, NFR6.322 |
| SC-2 | 표 해석은 표 줄의 첫 칸만 본다. 돌려주는 것은 `{ rowKey, title, location }`뿐이고 메모 칸은 값으로 만들지 않는다. 제목은 다음 순서로 정리한다. 강조 표시(`**`, `__`, 백틱)를 지우고, 제어 문자를 지우고, 공백을 하나로 줄이고, 120자로 자른다(BR325.2) | `record-reader/deferred-backlog.ts` `parseDecisionRows`(순수) | NFR2.323 |
| SC-3 | 질의는 닫혀 있다. 이름은 `spaceKey`·`intentKey`만 받고, 다른 이름은 400 `{ field: 'query' }`다. 둘 다 있어도 400이다. 빈 값이나 `MAX_KEY_LENGTH` 초과는 400 `{ field: 'spaceKey' \| 'intentKey' }`다. 이 스냅샷에 없는 키는 404다. 필드 이름은 고정 문자열이고, 요청 값은 답과 로그 어디에도 돌아가지 않는다(U23 `closedQuery` 방식) | `u11-briefing/anomalies/routes.ts` | NFR2.325 |
| SC-4 | 답에는 사람 필드가 없다. 계약 C48의 `target.kind`에는 `person`이 남아 있다(바꾸면 깨지는 변경). 그래서 판정 파일 안에서는 좁은 타입 `DetectedTarget`(kind: space·intent·stage만)을 쓰고, 이 타입에서 C48 타입으로만 옮긴다. `person` 대상은 컴파일 단계에서 만들 수 없다. 실행 중 값은 S6이 다시 확인한다. 근거는 이름·수·단위뿐이다 | `detect.ts` 타입, 계약 파일 | NFR2.322 |
| SC-5 | 로그 객체의 타입은 숫자 필드와 readState 열거 값만 허용한다(`AnomaliesLog` 타입). 기록 글자가 들어갈 자리가 타입에 없다. 이벤트 이름은 고정 문자열 셋이다(observability-design.md) | `u11-briefing/anomalies/service.ts` `log*` | NFR2.324, NFR2.328~2.329 |
| SC-6 | 모든 답에 `cache-control: no-store`를 붙인다(성공·오류 모두). Host·Origin 검사와 보안 머리는 공용 HTTP 경계가 그대로 맡는다. 이 단위에는 쓰기 경로가 없다 | `routes.ts` | NFR2.325 |
| SC-7 | 경계는 ESLint로 막는다(2절). 서버 `u11-briefing`은 앞 단위의 문(index·directory)과 snapshot·contracts만 가져온다. fs·net 모듈, `fetch`·`XMLHttpRequest`·`WebSocket`, 동적 fs·net 불러오기, 실행 중 만드는 RegExp는 금지다. 판정 파일은 시계도 쓰지 않는다 | `eslint.config.js` | NFR2.326, NFR11.321 |
| SC-8 | 화면은 기록 글자를 React 글자 자식으로만 그린다(`react/no-danger`). 상세 링크는 서버가 만든 앱 안 경로다. 서버는 경로 조각마다 키를 `encodeURIComponent`로 넣는다. 웹의 `isAppPath(path)`는 다음을 모두 만족할 때만 참이다. (1) `/`로 시작한다. (2) 두 번째 글자가 `/`도 `\`도 아니다. (3) 어디에도 `\`와 제어 문자(U+0000~U+001F, U+007F)가 없다. (4) `decodeURIComponent`한 값도 (1)~(3)을 만족한다(풀기 실패는 거짓). 거짓이면 링크 없이 글자만 그린다. 앱 밖으로 나가는 링크는 없다 | `AnomalyRow.tsx`, `src/web/u11-briefing/app-path.ts` | NFR2.322 |
| SC-9 | 데모 파일은 지어낸 값만 쓴다. `demo/demo-guide.json`의 `anomalyAsOf`, `demo/workspaces/orders/.../deferred-backlog.md`(가상의 "내보내기 파일 보관 기간")가 여기에 든다. 실명·이메일·사내 이름이 없다 | 데모 데이터 | NFR2.327 |
| SC-10 | 바깥 전송이 없다. 이 단위에는 모델 클라이언트도 바깥 호출도 없다. 뒤 단위의 사실 묶음(U33)은 이 목록에서 결정 대기 라벨을 싣지 않는다(4절) | 경계 + 뒤 단위 규칙 | project.md Forbidden |

## 2. ESLint 경계 (SC-7, NFR11.321 — 메시지 41 → 47)

U23·U24 블록과 같은 모양으로 더한다. 메시지는 모두 `u11-briefing` 전체 이름을 쓴다.

| 상수 | 막는 것 | 붙는 블록 |
|---|---|---|
| `u11Whole` | 서버 U1~U10이 `server/u11-briefing`의 어떤 파일도 가져오지 않는다(앞 단위만 의존) | 서버 앞 단위 블록 전부(공용 서버 패턴 목록에 더함) |
| `u11ServerWhole` | 웹이 `server/u11-briefing`을 가져오지 않는다 | 웹 공용 패턴(`WEB_RESTRICTED_PATTERNS`) |
| `u11WebWhole` | 웹 어느 파일도 `web/u11-briefing`을 가져오지 않는다. 자리 주인(web-u3·u4)은 등록된 자리로만 받는다(C59, ADR-007) | 웹 공용 패턴 |
| `u11ScreenBoundary` | `web/u11-briefing`은 앱 셸·VisualKit·api 클라이언트·공용 계약·U3 자리 도우미만 가져온다 | `src/web/u11-briefing/**` 블록 |
| `u11ReadOnlyMessage` | 서버 `u11-briefing`의 fs·net 모듈, 바깥 호출 전역, 동적 불러오기를 막는다 | `src/server/u11-briefing/**` 블록 |
| `u11PureMessage` | `anomalies/detect.ts`에서 시계(`Date.now`, `new Date()` 인자 없음, `performance`)를 막는다 | `detect.ts` 블록 |

- 기존 앞 단위 내부 패턴(`u3Internals`·`u4Internals`·`u5Internals`·`u9Internals`, `recordReaderInternals`, `u6Whole`·`u8Internals`)은 그대로 다시 쓴다. U7은 `index.ts`만 허용한다(`loadAnomalyAsOf`를 main.ts가 넘기므로 서버 u11은 U7을 가져오지 않는다. 따라서 `u7Whole`을 쓴다).
- 경계 시험은 기존 `lint-boundaries.test.ts` 방식이다. 금지된 가져오기가 든 임시 파일 여섯 개를 ESLint API로 돌려, 각 메시지가 한 번씩 나오는지 본다.
- 메시지 개수 47은 계획값이다. 코드 요약에 `eslint.config.js`의 `message:` 실제 개수를 적는다. NFR11.321의 "43"은 이 표로 고친다.

## 3. 위협과 대응

| 위협 | 결과 | 대응 |
|---|---|---|
| 아주 큰 deferred-backlog(또는 stat 뒤 커지는 파일) | 서버가 느려지고 메모리를 쓴다 | SC-1 상한과 limit+1 읽기 |
| deferred-backlog가 루트 밖을 가리키는 링크 | 다른 파일을 읽는다 | SC-1 `openInside`(실제 경로 검사) |
| 메모 칸·표 밖 글자가 화면·로그로 샘 | 기록 원문이 퍼진다 | SC-2(메모 칸을 값으로 만들지 않음), SC-5(로그 타입) |
| 행 제목에 마크다운·HTML·제어 문자 | 화면 주입 | SC-2 정리 + SC-8 글자 자식 |
| 질의에 긴 값·모르는 이름 | 오류 메시지로 값이 돌아오거나 로그에 남음 | SC-3 고정 필드 이름 |
| 응답의 사람 이름 | 사람 정보가 퍼진다 | SC-4. 이 API는 127.0.0.1 화면에만 간다 |
| 뒤 단위가 이 목록을 그대로 바깥 모델로 보냄 | 기록 원문(행 제목)이 바깥으로 나간다 | 4절 규칙 + U33 시험 |
| 웹 u3·u4가 u11 화면을 직접 가져옴 | 진입 묶음이 커지고 경계가 깨진다 | `u11WebWhole` |

## 4. 뒤 단위에 주는 규칙

- **U33(사실 묶음):** 이 목록에서는 종류·심각도·대상 종류별 개수와 근거 숫자만 쓴다. `target.label`(인텐트 라벨, 스페이스 이름, 행 제목), `origin.location`, `detailPath`는 싣지 않는다. 대상 키가 필요하면 U34 가명 처리를 거친 뒤에만 쓴다. U33 FD는 이 규칙을 시험으로 확인한다(사실 묶음 직렬화에 데모 행 제목 표본이 0건).
- **U35(Bedrock 클라이언트):** `u11ReadOnlyMessage` 블록의 바깥 호출 금지에서 예외는 클라이언트 모듈 한 파일뿐이다. 그 블록을 넓히지 않고 파일 하나짜리 예외 블록을 더한다.
- **U35·U36(설정 화면의 브리핑 부분):** 계약 요약의 비계약 통합 지점대로 web-u2만 `web/u11-briefing`을 직접 가져온다. 그때 U24의 web-u2 예외 블록(`WEB_PATTERNS_WITH_U10`)과 같은 방식으로, `u11WebWhole`만 뺀 패턴 목록을 web-u2 블록에 둔다. 새 메시지는 생기지 않는다. 이번 단위에서는 web-u2도 막혀 있다.

## 5. 시험 설계

| 시험 | 확인하는 것 | 통제 |
|---|---|---|
| S1 | deferred-backlog 65,536B는 읽고, 65,537B는 `too-large` 문제와 빈 목록이다. 다른 스페이스 기록은 그대로다 | SC-1 |
| S2 | stat 뒤 커지는 가짜 파일(읽기가 limit+1B를 돌려줌)은 `too-large`다 | SC-1 |
| S3 | 루트 밖을 가리키는 링크는 `unsafe-path` 문제이고, 링크 대상 파일은 열리지 않는다(가짜 fs 호출 기록) | SC-1 |
| S4 | 표 해석: 첫 칸만 쓰고, "결정 필요"로 시작하는 행만 남기며, 강조와 제어 문자를 지우고 120자로 자른다. 메모 칸 표본 글자는 결과 직렬화에 0건이다 | SC-2 |
| S5 | 질의: 모르는 이름, 둘 다, 빈 값, 긴 값은 400이고 필드가 고정 이름이다. 모르는 키와 `__proto__`·`constructor`·`toString` 키는 404다(`lookupKey`). 오류 본문과 로그에 요청 값 표본이 0건이다 | SC-3 |
| S6 | 데모 세계 응답 JSON에 사람 매핑표의 이름·이메일 표본이 0건이고, `target.kind`가 space·intent·stage뿐이다 | SC-4 |
| S7 | 로그 감시: 모든 로그 인자의 문자열 값이 고정 이벤트 이름과 readState 값뿐이다. 데모 행 제목·라벨 표본이 0건이다 | SC-5 |
| S8 | 200·400·404·409 답 모두 `cache-control: no-store`다 | SC-6 |
| S9 | 경계: 금지 가져오기 여섯 가지가 각 메시지로 실패한다 | SC-7 |
| S10 | 화면: `<b>`·`[링크](x)`가 든 제목이 글자 그대로 보이고 요소가 생기지 않는다. detailPath 표본 `//evil`, `/\evil`, `/%5Cevil`, `/%2F%2Fevil`, `https://x`, `javascript:x`, 제어 문자가 든 경로, 풀기 실패(`/%E0%A4%A`)는 링크가 되지 않는다. 서버가 만든 실제 경로(키에 `/`·`:`·공백이 든 표본)는 링크가 된다 | SC-8 |
