# 기술 스택 결정 — U2 수집 완성

> 입력: U1 `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`(앱 전체 스택: TypeScript, Node.js `>=22`, Fastify, React + Vite + Cloudscape, Vitest, Playwright, ESLint + Prettier, npm), `construction/u2-ingestion/functional-design/rules.md`(BR6~BR15), 기능 설계 `functional-design-questions.md`(Q3: isomorphic-git).
>
> U1의 스택을 그대로 쓴다. 이 단위에서 새로 묻는 질문은 없다. 기능 설계에서 Git 방식(Q3)과 데이터 폴더(Q2)를 정했고, 나머지 목표는 요구사항에서 정해져 있다.

## 더하는 것

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| Git | `isomorphic-git`(실행 의존) | 외부 프로그램을 실행하지 않음(U1 NFR2.8 유지). clone·fetch·log·readBlob을 JavaScript로. 자체 HTTP 클라이언트를 넘길 수 있어 이동 응답·인증을 직접 다룸(BR12.4) | git 명령 실행: `child_process` 예외가 필요(Q3에서 버림) |
| HTTP 클라이언트 | Node 내장 `fetch`(undici)로 isomorphic-git용 클라이언트를 직접 작성 | `redirect: 'manual'`로 이동 응답을 직접 처리하고 같은 출처만 따라간다(NFR2.10). 클라이언트는 **동기화 한 번마다 새로 만들고**, 그 동기화의 `AbortController`를 클로저로 들고 있다가 모든 `fetch` 호출에 그 `signal`을 넘긴다. 그래서 isomorphic-git이 요청마다 signal을 넘겨 주는지와 관계없이 중단(모드 전환)·전체 5분·무응답 30초(응답 본문 스트림에 바이트가 30초 오지 않으면 abort)를 걸 수 있다. 추가 의존 없음 | isomorphic-git 기본 `http/node`: 이동 응답을 자동으로 따라가 BR12.4를 지킬 수 없음 |
| Git 이력 조회 | 출처마다 HEAD에서 이력을 **한 번만** 훑으며 조회 대상 파일 전부의 최초 커밋과 표식 파일 커밋을 함께 모은다(파일마다 `log({ filepath })`를 따로 부르지 않음) | 파일 수에 비례해 이력을 여러 번 훑는 비용을 피함(NFR1.20, NFR1.21). 값을 찾은 결과는 캐시(BR12.5) | 파일마다 `log` 호출: 대상 20개면 이력을 20번 훑음 |
| 해시 | Node 내장 `crypto` SHA-256 | 커서 앞부분 요약(BR10.1), sourceId | — |
| 앱 데이터 폴더 경로 | 직접 구현(운영체제별 3갈래, BR6.1) | 의존을 늘리지 않음 | `env-paths` 패키지: 기능이 작아 직접 작성 |
| 일정 | Node `setTimeout` 하나(다음 실행 한 번씩 다시 잡음) | 주기 1~1440분, 한 번에 하나(BR11) | cron 라이브러리: 필요 없음 |

## 경계 규칙 갱신

- `src/server/record-reader/`의 파일 접근은 여전히 `safe-fs.ts`만 쓴다. U2가 더하는 읽기 함수는 `open`(읽기 전용 핸들)과 `fstat`, 핸들의 `read`다(BR10.1). 쓰기 함수는 여전히 없다.
- `safe-fs`는 허용 루트를 받아 만드는 방식(`createSafeFs(root)`)으로 바꾼다. 워크스페이스용과 `<홈>/.claude`용(BR15.5)을 따로 만든다. ESLint 예외를 새로 열지 않는다.
- isomorphic-git에 넘기는 fs는 두 가지다. 로컬 출처용은 safe-fs의 읽기 함수만 감싼 fs(쓰기 함수를 부르면 오류), Git 호스팅 복제본용은 `src/server/source-registry/git/`의 쓰기 가능한 fs다.
- 앱 데이터 폴더에 쓰는 코드는 `src/server/app-settings/` 한 곳에만 둔다. ESLint로 그 폴더 밖에서 쓰기용 `fs` 함수를 쓰지 못하게 막는다. 예외는 Git 복제본을 쓰는 `src/server/source-registry/git/`(isomorphic-git에 넘기는 fs)뿐이다.
- `child_process`·`worker_threads` 금지는 그대로다(U1 NFR2.8).

## 명령

U1 명령을 그대로 쓴다(`npm start`, `npm run verify`, `npm run audit`). 더하는 명령은 하나다.

| 명령 | 하는 일 |
|---|---|
| `npm run demo:audit` | `node scripts/make-demo-audit.mjs` — 데모 감사 기록을 고정 시드로 다시 만든다(BR14.1). 결과는 커밋한다 |

## 품질·접근성 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR9.5 | U2 시험을 더해도 전체 줄 커버리지 80% 이상을 지킨다(기준값 그대로). Git 시험은 저장소 안의 가짜 Git HTTP 서버(시험 안에서 띄움)로 하고 실제 인터넷에 접속하지 않는다 | `npm run verify` |
| NFR9.6 | 데모 감사 기록은 `npm run demo:audit`을 다시 돌려도 같은 내용이다(고정 시드). 시험이 스크립트 결과와 커밋된 파일이 같은지 확인한다 | 시험 |
| NFR7.3 | 상단 표시줄(모드 스위치, 언어, 테마, 다시 읽기)과 설정 화면(출처 추가 양식, 출처 표, 제거 확인)을 키보드만으로 쓸 수 있고, 라이트·다크 모두 axe 심각·중대 위반 0건이다 | 끝-끝 시험 |
| NFR7.4 | 알림(일부 실패, 자동 읽기 실패, 전환 중·실패, 처음 켤 때)은 화면 읽기 프로그램이 읽는 알림 영역으로 보인다(Cloudscape Flashbar·Alert) | 끝-끝 시험의 접근성 트리 확인 |

## Assumptions & Open Questions

None.
