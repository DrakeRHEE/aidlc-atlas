# 보안 요구사항 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `functional-design/`(BR107.2·BR108.1·BR108.2·BR109·BR110·BR113.2·BR114.4), `nfr-requirements-questions.md`(Q1 A 크기 한도), `inception/requirements-analysis/requirements.md`(NFR2 경로 안전·읽기 전용·크기 상한, NFR4 실제 데이터 금지, NFR5 조회 전용, NFR11 기록 해석은 record-reader만), `inception/contract-design/contract-summary.md`(C30·C31), `src/server/record-reader/safe-fs.ts`, `src/server/source-registry/register.ts`, project.md Forbidden.
>
> 새 표면: 새 출처 종류 하나(등록 경로), 새로 읽는 파일 여섯 종류(읽기만), `GET /sources`의 샘플 줄. 플러그인 폴더 안의 글자는 신뢰하지 않는 입력이다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.151 | 경로 안전: 플러그인 폴더와 하니스 세 파일은 지난 안전 fs(출처 루트 기준 실제 경로)로만 읽는다. `DirEntry`에는 링크 표시가 없으므로 하위 항목마다 `lstat`으로 링크인지 가리고 실제 경로를 확인한다. 실제 경로가 루트 밖이면 건너뛰고 `unsafe-path` 하나를 센다. 루트 안 링크는 따라가되 같은 실제 경로는 한 번만 읽고, 루트 자신을 가리키는 링크는 건너뛴다(고리 없음). 읽을 경로는 출처 위치와 고정 이름(`.aidlc-plugin/plugin.json`, `stages/`, `contributions/`, `tools/data/…`)으로만 만든다 | 읽기 시험(루트 밖 링크 폴더·파일, 루트 안 링크, 루트 자신을 가리키는 링크, 서로 가리키는 링크 고리) |
| NFR2.152 | 크기·개수 한도(Q1 A, Q2 A). 한도마다 단위를 정한다.<br>- `plugin.json` 64KB(파일 크기). 넘으면 `too-large`.<br>- `stages/*.md`·`contributions/*.md`: 파일 크기와 상관없이 **앞 16KB만 읽는다**. 그 안에서 frontmatter 닫는 `---`를 찾으면 정상, 못 찾으면 그 파일만 건너뛰고 `too-large` 하나.<br>- 플러그인 하나의 단계 파일 200개, 오버레이 파일 200개(각각, 모든 페이즈 폴더 합). 넘으면 이름순 앞 200개 + `too-many-files` 하나.<br>- `plugin-compose-*.json` 16KB(파일 크기). 하니스 하나의 도장 파일 200개(넘으면 이름순 앞 200개 + `too-many-files`).<br>- `stage-graph.json` 2MB(파일 크기). 캐시에는 걸러낸 플러그인 노드만 남긴다.<br>- 폴더 하나의 플러그인 200개 = **매니페스트가 있는 하위 폴더** 200개(이름순, 매니페스트 없는 폴더는 세지 않음).<br>- `harness.json`은 지금 규칙 그대로(요청자 결정, Q1 A). 크기 상한이 없는 것은 알려진 위험으로 둔다.<br>한도 값은 상수 하나씩이다 | 읽기 시험: 16KB 넘는 단계 파일 + 앞부분 frontmatter → 정상, 16KB 안에 닫는 줄 없음 → `too-large`, 각 파일 크기 한도 바로 위·아래, 201번째 항목 |
| NFR2.153 | 등록 입력 검사: `kind`는 정해진 값만(`registerBody` 열거에 `plugin-folder` 추가), `location`은 지금 로컬 검사(절대 경로, 2,048자, NUL 금지, 있는 디렉터리), `tokenEnvVar`는 이 종류에서 비어 있지 않으면 400. 400 응답은 `details.reason`과 필드 이름만(값을 되돌리지 않음) | 경로 시험(상대 경로, NUL, 긴 값, 없는 폴더, 토큰 변수) |
| NFR2.154 | 응답·로그 내용: 샘플 줄의 `location`은 앱 루트 절대 경로 대신 `demo/plugins`를 보인다. 읽기 문제의 파일 경로는 출처 루트 기준 상대 경로만이다. 로그는 출처 id·상태·수·시간만이고 플러그인 이름·경로·매니페스트 글자는 없다. 오류 객체의 메시지(`OutsideRootError` 등은 절대 경로를 담음)와 `err.message`는 로그와 응답에 쓰지 않는다 | 경로 시험(응답에 앱 루트 절대 경로 없음), 로그 대역 시험(루트 밖 링크 뒤 로그에 절대 경로 없음) |
| NFR2.155 | 기록 글자 취급: 매니페스트·frontmatter·도장·그래프에서 온 글자는 해석하지 않고 값으로만 싣는다(실행·평가·경로로 쓰지 않음). 제어 문자는 뺀다. 화면에 그리는 규칙(글자 자식으로만)은 U16·U17이 지킨다 | 읽기 시험(제어 문자, 마크업 글자 벡터) |
| NFR2.156 | JSON 해석 안전: 새 JSON 읽기와 frontmatter 읽기는 `openInside`로 연 핸들에서 한도 + 1바이트까지만 읽는다(지금 `trace.ts`와 같은 방식, `readInside`의 통째 읽기를 쓰지 않음). 한도 + 1바이트가 읽히면 `too-large`(frontmatter는 위 규칙)다. `JSON.parse`만 쓰고, 프로토타입 키(`__proto__`, `constructor`)가 있어도 필요한 필드만 복사해 결과 객체를 오염시키지 않는다 | 읽기 시험(`__proto__` 벡터, `stat`은 작게 말하고 실제는 큰 fs 대역) |
| NFR4.151 | 샘플 데이터(샘플 플러그인 폴더, 하니스 파일, studio 워크스페이스, 감사 기록)는 지어낸 값이다. 이메일은 `example.com`, URL은 `github.com/demo-*`만 쓴다. 저장소 검사 시험이 실제 이름·이메일 꼴을 찾는다 | 저장소 검사 시험 |
| NFR5.151 | 조회 전용: 플러그인 폴더와 하니스 파일에 쓰지 않는다. 설치·합성·켜기와 `aidlc` 명령 실행도 없다. 쓰기는 지금처럼 출처 구역 파일 저장(등록)만이다 | ESLint(record-reader 쓰기 fs 금지 — 지금 규칙), 코드 리뷰 |
| NFR11.151 | 경계: 새 해석(매니페스트, frontmatter `slug:`·`target:`, 도장, 그래프)은 `src/server/record-reader/` 안에만 둔다. 다른 단위는 `src/shared/contracts/records.ts` 모양만 본다 | ESLint 경계 규칙, 경계 린트 시험 |

## Assumptions & Open Questions

- [assumption] 플러그인 폴더는 이 컴퓨터의 로컬 폴더뿐이다. Git 호스팅 플러그인 폴더는 범위 밖이라 네트워크 표면이 늘지 않는다.
