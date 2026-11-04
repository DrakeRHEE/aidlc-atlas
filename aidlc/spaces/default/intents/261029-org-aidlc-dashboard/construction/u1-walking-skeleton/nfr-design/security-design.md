# 보안 설계 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-requirements/security-requirements.md`(NFR2.1~NFR2.8, NFR4.1, NFR5.1), `construction/u1-walking-skeleton/functional-design/rules.md`(BR1.6, BR1.8, BR2.8, BR4.3, BR5.5), `logical-components.md`, `inception/contract-design/contract-summary.md`(C1).

## 방어 층

```mermaid
flowchart LR
  B[브라우저] -->|127.0.0.1만| L1[바인딩]
  L1 --> L2[Host 검사]
  L2 --> L3[Origin 검사<br/>GET·HEAD 아닌 요청]
  L3 --> L4[처리기<br/>스키마 검사]
  L4 --> L5[응답 헤더<br/>CSP 등]
  L4 --> S[(스냅샷<br/>읽기 전용)]
  R[기록 읽기] -->|읽기만, 경로 확인, Git 미실행| F[(출처 폴더)]
  R --> S
```

<!-- Text fallback: 브라우저 요청은 127.0.0.1 바인딩, Host 검사, (변경 요청이면) Origin 검사, 스키마 검사를 차례로 거쳐 읽기 전용 스냅샷을 읽고, 응답에는 CSP 등 보안 헤더가 붙는다. 기록 읽기는 출처 폴더를 읽기만 하고, 경로를 확인하며, Git을 실행하지 않는다. -->

## 설계

| 요구 | 설계 |
|---|---|
| NFR2.1 바인딩 | `listen({ host: '127.0.0.1', port })`. 호스트 값은 코드 상수이고 설정·환경 변수로 바꿀 수 없다. 시험은 `server.addresses()`의 주소를 확인한다 |
| NFR2.2 Host 검사 | 모든 요청 앞의 `onRequest` 훅. 허용 목록 = `127.0.0.1:<port>`, `localhost:<port>`(실제 바인딩된 포트로 만듦). 그 밖이면 403 `FORBIDDEN_ORIGIN`(C1 오류 모양), 처리기를 부르지 않음 |
| NFR2.3 Origin 검사 | 같은 훅에서 메서드가 GET·HEAD가 아니면 `Origin`이 허용 목록(`http://127.0.0.1:<port>`, `http://localhost:<port>`)에 있어야 한다. 없거나 다르면 403. U1에는 이런 경로가 없지만 훅은 처음부터 켠다 |
| NFR2.4 비밀 값 | 원격 주소는 읽는 즉시 `URL`로 풀어 사용자 정보를 지우고(scp 형식은 `user@` 앞부분 제거), 지운 값만 스냅샷에 넣는다. 로거 설정에 `redact`로 `authorization`, `cookie` 헤더를 가린다. 요청 로그는 debug 수준에서만 경로와 상태 코드만 남긴다 |
| NFR2.5 글자 그리기·헤더 | 화면은 기록 값을 React의 글자 자식으로만 넣는다(`dangerouslySetInnerHTML` 금지, ESLint `react/no-danger` 오류). 서버 `onSend` 훅이 `Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`를 붙인다. Vite 빌드는 `build.assetsInlineLimit: 0`으로 `data:` 인라인 자원을 만들지 않는다(그래서 `img-src`·`font-src`를 넓히지 않음). Cloudscape가 실행 중 스타일을 넣어 콘솔에 CSP 위반이 나면 그때만 `style-src 'self' 'unsafe-inline'`을 더한다. Cloudscape CSS 안에 이미 든 `data:` 이미지·글꼴(빌드 설정으로 막을 수 없음) 때문에 위반이 나면 그때만 `img-src 'self' data:`, `font-src 'self' data:`를 더한다. 허용하는 완화는 이 셋뿐이고 스크립트 쪽은 넓히지 않는다(끝-끝 시험의 위반 0건이 판정). `npm run dev`(Vite 개발 서버)에는 걸지 않는다 |
| 개발 모드 | `npm run dev`는 Vite 개발 서버(`127.0.0.1:5173`)가 `/api`를 Fastify로 넘긴다(`changeOrigin: false`, Host 그대로). Fastify는 `ATLAS_DEV=1`일 때만 Host·Origin 허용 목록에 Vite 주소를 더한다. `npm run serve`·`npm start`는 이 값을 켜지 않는다 |
| 경로 매개변수 길이 | Fastify 기본 `maxParamLength`(100자)로는 `%2F`·한글이 인코딩된 키가 처리기 전에 404가 된다. 서버 생성 때 `maxParamLength: 20000`(디코딩 전 길이, 2048자 × 한 글자 최대 9자 인코딩 여유)을 준다. 처리기는 디코딩 뒤 2048자를 넘으면 400 `INVALID_INPUT` |
| NFR2.6 의존 취약점 | `npm run audit` = `npm audit --audit-level=high`(실행·개발 의존 모두, 요구 그대로). GitHub Actions에서 푸시마다 별도 작업 |
| NFR2.7 경로 안전 | `dirName` 검사(빈 값, `/`, `\`, `..`, 널 문자 거부) 뒤 `realpath`로 풀어 워크스페이스 루트의 `realpath` 접두사인지 확인. 아니면 건너뛰고 `unsafe-path` |
| NFR2.8 Git 미실행 | 외부 프로그램을 실행하지 않는다. `.git`이 폴더면 `<root>/.git/config`를 읽는다. 파일이면 첫 줄 `gitdir: <경로>`를 읽어 상대 경로는 워크스페이스 루트 기준으로 풀고, 그 폴더에 `commondir` 파일이 있으면 그 내용(상대 경로는 gitdir 기준)으로 한 번 더 옮긴다. 최종 폴더를 `realpath`로 풀었을 때 마지막 경로 조각이 `.git`인 폴더의 `config` 파일만 읽는다. 아니면 원격 없음으로 본다. Git 하위 모듈(`.git` 파일이 상위 저장소의 `.git/modules/<이름>`을 가리킴)도 이 조건에 맞지 않아 원격 없음(미분류)이 된다. AI-DLC 워크스페이스가 하위 모듈인 경우는 이번 범위에서 다루지 않는다는 뜻이고, 그런 워크스페이스는 표식 파일(`atlas-workspace.json`)로 원격을 지정하면 된다. 읽은 글자에서 `[remote "origin"]` 구역의 `url =` 줄만 꺼낸다 |
| 실행 금지 강제 | ESLint `no-restricted-imports`로 `child_process`, `node:child_process`, `worker_threads`를 `src/server/` 전체에서 막고, `no-restricted-syntax`로 그 이름들을 쓰는 동적 `import()`와 `require()`도 막는다. U2에서 Git 실행 모듈 하나만 예외로 연다 |
| NFR4.1 데모 데이터 | 시험이 `demo/workspaces/**`의 모든 글자 파일에서 이메일(`@`가 든 낱말)과 URL을 뽑아 허용 형식(`example.com`·`example.org`·`.test`, `github.com/demo-*`)만 있는지 확인 |
| NFR5.1 읽기만 | `src/server/record-reader/safe-fs.ts` 하나만 `node:fs/promises`를 가져오고, 거기서 `readFile`·`readdir`·`stat`·`lstat`·`realpath`만 감싸 내보낸다. ESLint `no-restricted-imports`로 `fs`, `node:fs`, `fs/promises`, `node:fs/promises`를 `src/server/record-reader/` 안의 다른 파일에서 막는다(쓰기 함수 이름을 하나하나 막는 대신 입구를 하나로 묶음). 시험은 읽기 전후 고정 데모 폴더의 파일 목록·`mtime`·내용 해시를 비교 |

## 입력 검사

- 모든 경로 매개변수(`orgKey`, `projectKey`, `spaceKey`, `intentKey`)는 URL 디코딩 뒤 2048자 이하인지 확인하고, 스냅샷의 키와 정확히 같을 때만 쓴다. 키로 파일 경로를 만들지 않는다.
- 쿼리 `page`는 Fastify 스키마로 1 이상 정수만 받는다(BR4.6). 모르는 쿼리는 스키마에서 걸러 버린다(`removeAdditional`).

## 인증·권한

없다. 로컬 단일 사용자 앱이다(security-requirements.md). 우회하는 검사도 없다.

## Assumptions & Open Questions

None.
