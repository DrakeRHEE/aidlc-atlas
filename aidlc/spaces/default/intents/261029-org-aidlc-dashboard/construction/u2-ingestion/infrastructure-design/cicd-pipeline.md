# CI/CD 파이프라인 — U2 수집 완성

> 입력: U1 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간), `construction/u2-ingestion/nfr-design/security-design.md`(가짜 Git 서버 시험, NFR2.13), `construction/u2-ingestion/nfr-design/performance-design.md`(합성 기록), `construction/u2-ingestion/nfr-design/reliability-design.md`, `infrastructure-specification.md`, team.md(Way of Working, Testing Posture).
>
> 흐름(로컬 검사 → 스쿼시 병합 → 푸시 → Actions 확인 → 태그)과 작업 두 개(`verify`, `audit`)는 U1 그대로다. U2는 아래만 더한다.

## U2가 더하는 것

1. **비밀 값 없이 Git 시험**: Git 호스팅 시험은 모두 시험 안에서 띄우는 **HTTPS 가짜 Git 서버**로 한다(`tests/u2-ingestion/fixtures/fake-git-server.ts`, `127.0.0.1`의 임의 포트, 시험이 끝나면 닫음). 앱은 `https://`만 받으므로 가짜 서버도 HTTPS다(같은 호스트의 `http://`로 보내는 302 시험에만 평문 서버를 하나 더 띄움). 이 서버는 isomorphic-git으로 만든 시험 저장소를 Git smart HTTP로 내주고, 시험마다 302 이동·헤더 지연·본문 중간 멈춤·401·큰 응답을 흉내 낸다. 진짜 GitHub·GitLab에는 접속하지 않으므로 **CI에 토큰 Secrets가 필요 없다**. 시험용 토큰은 시험 안에서 만든 가짜 값이다.
2. **시험 인증서와 신뢰**: `node:crypto`는 X.509 인증서를 만들지 못하므로 개발 의존 `selfsigned`(node-forge 기반)를 더한다(실행 의존 아님, `npm run audit` 대상에 포함해 높음 이상 0 확인).
   - Vitest **전역 준비 파일**(`tests/u2-ingestion/global-setup.ts`)이 시험 시작 전에 (a) 시험 CA와 그 CA가 서명한 서버 인증서(SAN `IP:127.0.0.1`, `DNS:localhost`), (b) 어느 CA도 서명하지 않은 별도 자체 서명 인증서를 임시 폴더에 만든다.
   - 같은 준비 파일이 `process.env.NODE_EXTRA_CA_CERTS`를 (a)의 CA 파일 경로로 둔다. Git 시험 프로젝트는 `pool: 'forks'`라 시험 프로세스가 준비 파일 **뒤에** 새로 시작되며 이 값을 물려받는다(`NODE_EXTRA_CA_CERTS`는 프로세스 시작 때만 읽힘). 앱 코드에는 시험용 신뢰 설정이나 검증 끄기 경로가 없다.
   - 성공·302·401·지연·큰 응답 시험은 (a) 서버로, NFR2.13 "인증서를 확인할 수 없음" 시험은 (b) 서버로 한다.
   - 인증서와 키는 임시 폴더에만 있고 전역 정리 단계에서 지운다. 저장소에 넣지 않는다.
3. **합성 기록**: 성능 시험의 합성 기록(출처 10개, 항목 20,000개, Git 저장소 5개)은 시험이 임시 폴더에 만들고 끝나면 지운다. 저장소에 커밋하지 않는다(BR14.2, project.md Forbidden).
4. **데이터 폴더 격리**: 모든 시험은 `ATLAS_DATA_DIR`를 시험별 임시 폴더로 준다. 이 컴퓨터나 CI 러너의 실제 앱 데이터 폴더를 건드리지 않는다. 저장소 안 경로 거부 시험은 이 저장소 경로를 그대로 쓴다(폴더가 생기지 않음을 확인).
5. **데모 감사 기록**: `npm run demo:audit`(고정 시드)로 만든 결과는 저장소에 커밋한다(데모 데이터라 허용). `verify`는 생성기를 다시 돌려 커밋된 결과와 바이트가 같은지 확인한다(`demo:audit --check`). 다르면 실패.
6. **권한 시험**: 폴더 700·파일 600 시험은 Linux 러너에서도 돈다. 러너의 umask와 관계없이 앱이 모드를 지정하므로 같은 결과다.
7. **시간 기준과 Vitest 프로젝트**: 성능 시험의 시간 목표는 U1처럼 CI에서 2배 여유. 설치된 Vitest 5에서는 `poolOptions`가 없어졌으므로 `vitest.config.ts`의 `test.projects`에 프로젝트를 더한다.

| 프로젝트 | include | 설정 | 이유 |
|---|---|---|---|
| `server` (U1) | U1·U2 서버 시험 중 아래 둘을 뺀 것 | U1 그대로 | — |
| `git` | `tests/u2-ingestion/server/git/**` | `pool: 'forks'`, `globalSetup: tests/u2-ingestion/global-setup.ts` | 시험 CA 신뢰(2번) |
| `memory` | `tests/u2-ingestion/server/memory/**` | `pool: 'forks'`, 최상위 `execArgv: ['--expose-gc']` | NFR1.16·NFR6.22 메모리 측정(`global.gc`) |
| `web` (U1) | U1·U2 화면 시험 | U1 그대로 | — |

   - 커버리지는 루트 `coverage` 설정 하나로 모든 프로젝트를 합쳐 계산하고, 80% 기준도 합친 값에 건다. `global.gc`가 없으면 메모리 시험은 건너뛰지 않고 실패한다(설정 누락을 숨기지 않음).

## 관문 (U1 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm test` | 위 시험 포함 Vitest 통과 + 줄 커버리지 80% 이상(전체 기준, U2 파일 포함) |
| `npm run test:e2e` | 설정 화면·처음 켤 때 안내·모드 전환·상단 표시줄 끝-끝 시험, axe 심각·중대 0 |
| `npm run lint` | ESLint 경계 규칙: 쓰기용 fs는 `app-settings/`·`source-registry/git/`에만, `child_process` 금지 유지, 기록 해석은 `record-reader/`에만 |
| `demo:audit --check` (`verify` 안) | 데모 감사 기록이 생성기 결과와 같음 |
| `npm run audit` | `isomorphic-git` 추가 뒤에도 높음 이상 0 |

## 비밀 값

- CI 비밀 값은 여전히 없다. 위 1번 때문이다. U1 cicd-pipeline.md의 "U2에서 토큰이 필요하면 GitHub Secrets에 `AIDLC_ATLAS_` 이름으로 넣는다"는 계획은 **U2에서 쓰지 않는다**(가짜 서버로 대체). `permissions: contents: read` 유지.
- 사용자 컴퓨터에서 실제 Git 호스팅 출처를 쓸 때의 토큰은 사용자 셸 환경 변수 `AIDLC_ATLAS_*`로만 준다. README에 "토큰은 읽기 전용 권한으로 만들 것"과 변수 설정 예를 적는다. 앱은 토큰을 파일에 쓰지 않는다(NFR2.9).

## 배포와 되돌리기

U1 그대로(태그 체크아웃 + `npm ci && npm start`). 데이터 폴더는 저장소 밖이라 되돌려도 남고, 필요하면 사용자가 `ATLAS_DATA_DIR`를 다른 빈 폴더로 주어 새로 시작할 수 있다.

## 무료 실행 시간

- U2 시험이 더해져 `verify` 한 번이 약 1~2분 늘 것으로 본다(인증서 생성은 시험 실행마다 한 번, 수 초)(가짜 서버 시험은 가짜 시계를 써서 30초·5분을 실제로 기다리지 않음). 푸시당 약 13~16분, 30번이면 약 480분으로 월 2,000분 안이다.
- 줄이는 기준(1,600분)은 U1 그대로.

## Assumptions & Open Questions

None.
