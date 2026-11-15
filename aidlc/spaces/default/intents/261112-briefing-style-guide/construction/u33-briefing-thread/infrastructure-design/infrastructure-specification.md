# 인프라 명세 — U33 u33-briefing-thread

> 입력: `construction/u33-briefing-thread/nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `logical-components.md`(LC1~LC16), `inception/domain-design/components.md`(BriefingService, FactPackBuilder, BriefingVerifier, BedrockGateway, BriefingScreens), `construction/u33-briefing-thread/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C50·C52·C54 변경·C55·C56), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음, 앱 데이터 폴더, AWS 자격 증명 다루기).

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음. 새 POST 경로도 같은 앱 훅을 지난다(security-design.md SC-1). CSP `connect-src`는 그대로다 |
| 서버 | Fastify 경로들 | 새 `GET /api/v1/briefings`, `POST /api/v1/briefings` |
| 바깥 호출 | Git 동기화뿐 | **없음.** U33은 가짜 포트만 붙인다. 실제 Bedrock 클라이언트와 자격 증명은 U35다 |
| 앱 데이터 폴더 | 지금 위치(0700) | 하위 폴더 `briefings/`(0700, 실제 모드에서 첫 저장 때만) |
| 클라우드 자원 | 없음 | 없음 |
| 새 실행 의존 | — | 없음(NFR7.331) |

U33 동안 실행 중인 앱에서 브리핑은 늘 꺼져 있다. 샘플 모드와 시험 전용 변수 `ATLAS_E2E_FAKE_BRIEFING=1`이 함께일 때만 켜지고, 그때도 가짜 포트(`modelId: fake`)다(security-design.md SC-7). 그래서 실제 모드에서는 `briefings/`가 생기지 않는다. 저장소 코드는 U35·U36이 실제 모드를 켤 때를 위해 미리 있는 것이다.

## 2. 앱 데이터 폴더 배치

```text
<앱 데이터 폴더>/                       0700  (prepareDataDir가 저장소 안이면 거부)
  settings 부분 파일들 …                  0600  (지금)
  read-cache/ …                           0700  (U31, 지금)
  briefings/                              0700  (새, 실제 모드의 첫 저장 때)
    <keyId 32자>.json                       0600  (항목 하나, 최대 256 KiB)
    <같은 이름>.json.tmp-<pid>-<임의>        0600  (쓰는 중에만, 시작 때 정리)
```

<!-- Text fallback: 앱 데이터 폴더(0700) 안에 지금의 설정 부분 파일들과 U31의 read-cache 폴더가 있다. 이 단위는 briefings 폴더(0700)를 더한다. 이 폴더는 실제 모드에서 첫 브리핑을 저장할 때 생긴다. 안에는 keyId 32자 이름의 json 파일(0600, 최대 256 KiB)이 항목마다 하나 있고, 쓰는 중에만 같은 이름 뒤에 .tmp-pid-임의가 붙은 임시 파일이 생기며 시작 때 정리된다. -->

- 디스크 쓰기량: 생성이 성공할 때 항목 하나(보통 수 KB, 최대 약 47KB 실측)다. 조회·캐시 적중·5분 자동 다시 읽기는 아무것도 쓰지 않는다.
- 상한: 30일, 200개, 폴더 20 MB(scalability-design.md 3절). 넘으면 오래된 것부터 지운다.
- 시작 정리: 남은 임시 파일을 지우고, 깨진 항목은 지운다. 다른 이름과 심볼릭 링크는 읽지도 지우지도 않는다(security-design.md SC-5·SC-6).
- 디스크가 가득하면 쓰기만 실패한다. 결과는 메모리에 남아 보인다(reliability-design.md 4절).
- 지우는 길: 자동 정리와 손으로 폴더 지우기(README)다. 화면 단추는 U36이 더한다(요구 2절).

## 3. 웹 묶음에 주는 영향

- 진입: `boundary.tsx`의 두 자리 불러오기 경로와 `bundlesOf`의 `prefix` 인자다. 새 진입 문구는 없다. 목표 +300B 이하, 어림 +30~150B다(Node 22 판정, 지금 여유 4,268B).
- 새 지연 청크 `briefing`(한도 16,384B 시작값): 카드·문장·상태 훅·지연 문구다. 이 청크는 꺼짐 상태에서 `AnomalySlot`을 그리려고 `anomalies` 청크를 정적으로 가져오므로, 경로 크기는 두 청크의 합이다(어림 약 8.5KB).
- 지연 청크 `anomalies`(3,453B / 16,384B): 브리핑 파일을 빼므로 그대로다.
- 서버 코드와 Bedrock 패키지 이름은 진입에 없다(ESLint 경계, check-bundle 진입 금지 글자).

## 4. 설정과 모드

| 이름 | 어디 | 값 | 누가 |
|---|---|---|---|
| `ATLAS_E2E_FAKE_BRIEFING` | 환경 변수(시험 전용) | `1`이면 샘플 모드에서만 가짜 포트를 켬. 실제 모드에서는 무시 | `playwright.config.ts`의 두 번째 서버만 |
| 모델 설정(`BriefingModelConfig`) | main.ts의 상수 | `modelId: 'fake'`, 지역·프로필 빈 글자, `timeoutMs: 60_000`, 토큰 상한 시작값 | U35·U36이 실제 값과 설정 화면을 더함 |

- 새 앱 설정 항목은 없다. 앱 설정에 들어갈 프로필 이름·지역은 U35·U36이 더한다(팀 관행: 프로필 이름과 리전만 저장).
- e2e는 서버 둘이다(reliability-design.md 7절). 4781은 지금 그대로(브리핑 꺼짐)이고, 4782는 자기 임시 앱 데이터 폴더와 변수를 가진다. 둘 다 샘플 모드라 디스크 캐시를 쓰지 않는다. 두 번째 서버의 `webServer` 항목은 다음과 같다(검토 Minor).

  ```text
  // illustrative
  E2E_BRIEFING_PORT = 4782                       (playwright.config.ts에서 내보냄)
  E2E_BRIEFING_DATA_DIR = join(tmpdir(), 'aidlc-atlas-e2e-briefing-data')   (4781의 E2E_DATA_DIR과 다른 폴더)
  command: rm -rf "<E2E_BRIEFING_DATA_DIR>" && ATLAS_DATA_DIR="<E2E_BRIEFING_DATA_DIR>" ATLAS_DEMO_SELF=off ATLAS_PORT=4782 ATLAS_E2E_FAKE_BRIEFING=1 npm run serve
  url: http://127.0.0.1:4782/api/v1/health
  reuseExistingServer: false
  timeout: 60_000   (빌드가 없으므로 첫 서버의 180초보다 짧음)
  stdout·stderr: 'pipe'
  ```

  빌드는 하지 않고 첫 서버가 만든 `dist/`를 쓴다. Playwright 1.64.1은 배열의 서버를 하나씩 띄운다(첫 서버의 health 응답 뒤에 둘째가 시작함, 검토 확인). Host·Origin 허용 목록은 서버가 받은 `ATLAS_PORT`로 만들어지므로, 4782 서버는 `127.0.0.1:4782`·`localhost:4782`를 받는다.
- 기존 e2e 명세 여럿(u13·u14·u17·u24 등)은 `E2E_PORT`(4781)로 만든 `ORIGIN` 상수를 쓴다. U33 명세는 `test.use({ baseURL })`와 `E2E_BRIEFING_PORT`로 만든 `ORIGIN`만 쓰고, 4781에 묶인 상수나 헬퍼 인자를 가져오지 않는다. 기존 `E2E_PORT` 내보내기는 그대로 둔다.

## 5. AWS와 자격 증명

U33은 AWS를 부르지 않는다. 자격 증명, 프로필, IAM 권한, 리전 설정이 없다. 기본 AWS 프로필(관리자)을 쓰지 않는다는 팀 관행과 최소 권한 프로필(`bedrock:InvokeModel`만)은 U35가 README와 함께 맞춘다. GitHub Actions에는 지금처럼 AWS 자격 증명이 없다.

## 6. 되돌리기

- `git revert <u33 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다.
- 옛 버전은 `briefings/`를 모른다. 지금 `prepareDataDir`는 하위 폴더를 보지 않으므로 폴더는 읽히지도 지워지지도 않고 남는다(reliability-design.md 6절, 시험 하나). U33 동안에는 실제 모드가 꺼져 있어 이 폴더가 생기지도 않는다.
- U32 특이점 서비스의 목록 두 칸은 메모리 안의 변화라 되돌리기에 영향이 없다.
- 새 실행 의존이 없으므로 `npm ci`를 다시 돌릴 필요가 없다.

## 7. 비용

클라우드 비용이 없다. 가짜 포트만 부르므로 모델 호출 비용도 없다. 로컬 디스크는 실제 모드에서 최대 20 MB다.
