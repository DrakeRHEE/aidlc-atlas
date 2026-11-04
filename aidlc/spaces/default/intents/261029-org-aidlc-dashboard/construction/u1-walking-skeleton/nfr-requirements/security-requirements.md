# 보안 요구 — U1 걷는 뼈대

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR4, NFR5), `construction/u1-walking-skeleton/functional-design/rules.md`(BR1.6, BR1.8, BR2.8, BR3.2, BR4.1, BR4.3, BR5.5), `inception/contract-design/contract-summary.md`(C1), `tech-stack-decisions.md`.

## 위협 모델 (U1 범위)

U1은 이 컴퓨터에서만 도는 단일 사용자 앱이다. 로그인은 없다. 지키는 것은 세 가지다. 기록 내용(의사결정 원문, 사람, 비용), 출처 폴더의 무결성(읽기만), 그리고 이 컴퓨터의 다른 비밀 값이다.

| 위협 | 경로 | 대응 |
|---|---|---|
| 같은 네트워크의 다른 기기가 접속 | 0.0.0.0 바인딩 | NFR2.1 |
| 다른 웹 페이지가 브라우저를 통해 이 앱을 부름 (DNS 재바인딩, 사이트 간 요청) | 브라우저가 열려 있는 동안 악성 페이지 | NFR2.2, NFR2.3 |
| 기록 글자에 든 스크립트가 실행됨 | 인텐트·스페이스 이름 | NFR2.5 |
| 기록 폴더 이름으로 다른 파일을 읽음 | `intents.json`의 `dirName`에 `..` | NFR2.7 |
| 원격 주소의 토큰이 화면·로그에 나옴 | `https://user:token@…` origin | NFR2.4 |
| 출처 폴더가 바뀜 | 잠금·캐시 파일 생성 | NFR5.1 |
| 실제 사내 데이터가 저장소에 들어감 | 시험 데이터 | NFR4.1 |
| 의존 패키지의 알려진 취약점 | npm 의존 | NFR2.6 |
| 믿을 수 없는 폴더에서 Git을 실행해 저장소 설정의 명령이 실행됨 (fsmonitor·hook·별칭, 소유자 불일치, 비밀번호 입력 대기) | 출처 폴더의 `.git/config` | NFR2.8 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR2.1 | 서버는 `127.0.0.1`에만 바인딩한다. 바인딩 주소는 설정으로 바꿀 수 없다 (BR4.1) | 시험: 서버가 연 소켓 주소가 127.0.0.1인지. 다른 주소로 접속하면 연결 거부 |
| NFR2.2 | `Host` 헤더가 `127.0.0.1:<port>` 또는 `localhost:<port>`가 아닌 요청은 403 `FORBIDDEN_ORIGIN` (BR4.3) | 시험: `Host: evil.example`로 요청하면 403 |
| NFR2.3 | GET·HEAD가 아닌 요청은 `Origin`이 `http://127.0.0.1:<port>` 또는 `http://localhost:<port>`가 아니면 403 (BR4.3). `Origin`이 없는 요청도 403이다(브라우저는 이런 요청에 Origin을 붙이므로, 없으면 이 앱의 화면이 아님). U1에는 상태를 바꾸는 API가 없지만 규칙은 처음부터 건다 | 시험: 다른 Origin의 POST가 403, Origin 없는 POST가 403 |
| NFR2.4 | 비밀 값은 코드·저장소·로그·응답·화면에 남지 않는다. 원격 주소의 사용자 정보는 읽는 즉시 지운다 (BR2.8) | 시험: `https://user:token@host/o/r` origin을 가진 시험 워크스페이스에서 응답·로그에 `token`이 없음 |
| NFR2.5 | 기록에서 온 글자는 글자로만 그린다(HTML로 넣지 않음). `npm run serve`의 응답에 `Content-Security-Policy: default-src 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`를 붙인다 (BR5.5). Cloudscape가 실행 중에 스타일을 넣어야 하면 `style-src 'self' 'unsafe-inline'`만 더할 수 있고, 스크립트는 `'self'`만 허용한다. 개발용 `npm run dev`(Vite 개발 서버, `127.0.0.1`)에는 이 정책을 걸지 않는다 | 단위 시험: `<script>`가 든 이름이 글자로 보임. 통합 시험: 응답 헤더. 끝-끝 시험: 브라우저 콘솔에 CSP 위반이 0건 |
| NFR2.6 | `npm run audit`(`npm audit --audit-level=high`)에서 높음 이상이 없어야 한다. 네트워크가 필요하므로 `verify`와 따로 둔다. 병합 전에 네트워크가 되면 로컬에서 돌리고, GitHub Actions는 푸시마다 별도 작업으로 돌린다. 코드 변화 없이 새 공지로 실패하면 다음 Bolt에서 의존을 올려 고친다(그동안 실패를 숨기지 않음) | `npm run audit`, GitHub Actions의 audit 작업 |
| NFR2.7 | 기록 폴더 이름은 경로 조각 하나여야 하고, 실제 경로가 워크스페이스 루트 안이어야 한다. 아니면 건너뛰고 읽기 문제로 센다 (BR1.8) | 시험: `dirName: "../../etc"` 항목이 빠지고 `unsafe-path` 문제 |
| NFR2.8 | U1은 Git 명령을 실행하지 않는다. origin 주소는 워크스페이스 루트의 `.git/config` 파일을 글자로 읽어 얻는다. 루트의 `.git`이 `gitdir:` 파일(Git worktree)이면 그것이 가리키는 폴더에 `commondir`가 있을 때 그 공통 폴더의 `config`를, 없으면 그 폴더의 `config`를 읽는다. 따라가는 경로는 실제 경로로 풀어 `.git` 폴더 안의 `config` 파일 하나만 읽고, 그 밖의 파일은 열지 않는다. 형식이 맞지 않으면 원격 없음으로 본다. 이렇게 읽은 파일에서 `[remote "origin"]`의 `url`만 꺼낸다. 그래서 저장소 설정의 명령·hook이 실행되지 않고 입력 대기도 없다. Git 이력이 필요한 U2는 자기 NFR에서 Git 실행 보호(설정 무시, 입력 대기 금지, 시간 제한)를 정한다 | 시험: `core.fsmonitor`에 명령을 넣은 시험 저장소를 읽어도 그 명령이 실행되지 않음(표식 파일을 남기는 명령으로 확인) |
| NFR4.1 | 저장소의 고정 데모 기록에는 지어낸 이름과 `example.com`·`example.org`·`.test` 이메일, `github.com/demo-*` 주소만 있다 (BR3.2) | 시험: `demo/workspaces/` 아래 모든 파일에서 그 밖의 이메일·주소 형식을 찾으면 실패 |
| NFR5.1 | 출처 폴더의 어떤 파일도 쓰거나 바꾸지 않는다. Git은 원격 주소 조회(읽기)만 부른다 (BR1.6) | 시험: 읽기 전후 고정 데모 폴더의 파일 목록·수정 시각·내용 요약이 같음 |

인증·권한은 이번 인텐트에 없다(로컬 단일 사용자, deferred-backlog.md "역할별 열람 제한"). 보안상 어떤 검사도 건너뛰지 않는다.

## Assumptions & Open Questions

None.
