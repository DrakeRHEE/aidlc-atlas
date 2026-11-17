# 인프라 명세 — U35 u35-bedrock-client

> 입력:
> - 이 단위의 NFR 설계(`construction/u35-bedrock-client/nfr-design/` 아래)
>   - `security-design.md` SD-1~SD-9, ADR-U35-1
>   - `performance-design.md` 1~5절
>   - `reliability-design.md` RD-1~RD-8
>   - `scalability-design.md`, `observability-design.md`
>   - `logical-components.md` LC-1~LC-18
> - `inception/domain-design/components.md`(BedrockGateway, BriefingSettingsStore)
> - `construction/u35-bedrock-client/functional-design/functional-spec.md`
> - `inception/contract-design/contract-summary.md`(C50·C53·C54)
> - 팀 관행 Deployment
>   - 로컬 실행만, 127.0.0.1
>   - 앱 설정에는 프로필 이름·리전만
>   - 기본 프로필은 쓰지 않음
>   - 전용 최소 권한 프로필은 요청자가 만들고 README가 안내
>
> 이 단위는 AWS 자원을 만들지 않는다. 앱은 로컬 프로세스 하나 그대로이고, 바깥으로 나가는 길이 Bedrock `InvokeModel` 하나 늘 뿐이다. IaC(CDK·CloudFormation)는 두지 않는다. 앱을 AWS에 배포하는 일이 아니기 때문이다(팀 관행 Deployment).

## 1. 실행 환경

| 항목 | 지금 | U35 뒤 |
|---|---|---|
| 프로세스 | Node 22·24(CI), 로컬 Node 26, `npm start` | 그대로 |
| 바인딩 | `127.0.0.1` | 그대로 |
| 바깥 호출 | Git 동기화 | 하나 더한다: `https://bedrock-runtime.<설정 리전>.amazonaws.com`의 `InvokeModel`. U36이 실제 모드를 켠 뒤에만 나간다(BR352.3). |
| 브라우저 CSP `connect-src` | 자기 주소만 | 그대로. 브라우저는 바깥으로 가지 않는다 |
| 실행 의존 | 13개 | 15개(`@aws-sdk/client-bedrock-runtime`, `@aws-sdk/credential-provider-ini`). 새 설치 패키지는 27개다(dry-run) |
| 앱 데이터 폴더(0700/0600) | app-settings 섹션들, 브리핑 디스크 캐시 | 섹션 `briefing.json`이 생긴다(프로필 이름·리전·모델). 캐시 항목은 버전 2다 |
| 서버 메모리 | U33·U34 캐시, 가명표 | SDK 클라이언트 칸 하나와 은퇴 칸(RD-7), 설정 사본 하나 |

## 2. AWS 쪽 — 요청자가 준비하는 것 (README, SD-6)

앱은 이것을 만들지도 바꾸지도 않는다. 요청자가 자기 계정에서 손으로 준비하고, README가 순서를 적는다.

1. **IAM 사용자 또는 역할 하나.** 정책은 `bedrock:InvokeModel` 세 부분이다(SD-6). 첫째는 추론 프로필 ARN, 둘째는 원천 리전 기초 모델 ARN, 셋째는 리전 없는 global 기초 모델 ARN이다.
   - 이 단위 설계에는 계정 번호를 적지 않는다(`<account-id>`).
2. **로컬 프로필 하나.** `aws configure --profile <이름>`(접근 키) 또는 `aws configure sso --profile <이름>`으로 만든다.
   - 관리자 권한 `default` 프로필은 쓰지 않는다. 앱은 `default` 이름을 거절한다(BR355.1).
3. **Bedrock 모델 접근.** 그 계정에서 Claude Opus 5.5 접근이 열려 있어야 한다.
4. **호출 로깅 확인.** 계정의 Bedrock 모델 호출 로깅(CloudWatch·S3)이 켜져 있으면, 보낸 사실 묶음(가명)이 그 계정에 남는다. README는 이를 확인하라고 적는다.

이 준비와 실제 호출 1회는 Build and Test에서 한다(NFR12.351). 앱 설정 화면에서는 프로필 이름·리전·모델만 넣는다.

## 3. 비용 (NFR10, 성능 설계 1절)

| 항목 | 값 |
|---|---|
| 앱 인프라 비용 | 0. AWS 자원을 만들지 않는다 |
| 한 번의 호출(Opus 5.5, global) | 보통 약 14센트, 최악 48센트(입력 40,000 + 출력 16,000). 원천은 Anthropic 단가이고, Bedrock 청구와 다를 수 있다 |
| 지역 프로필(`us.` 등) | 위의 1.1배(추정) |
| 기간 비용 상한 | U36의 횟수 상한 × 최악 48센트 |
| Build and Test 수동 1회 | 최대 48센트 |
| 자동 시험·CI | 0. 바깥을 부르지 않는다 |

## 4. 되돌리기 (팀 관행 Deployment '되돌리기')

- 되돌릴 때는 직전 태그(`v0.4.0`)나 직전 `main`을 체크아웃하고 `npm ci`를 다시 돌린다. 의존 둘과 `package-lock.json`이 바뀌므로 `npm ci`가 필요하다.
- 옛 앱이 새 파일을 만나는 경우:
  - 캐시 항목 버전 2는 `version`으로 버리고 지운다. 그 범위는 다시 만든다(RD-4).
  - `briefing.json` 섹션은 읽는 코드가 없어 그냥 남는다. 다시 U35로 올라오면 그대로 읽는다.
- 새 앱이 옛 캐시 항목 버전 1을 만나면 비용 null로 읽는다.
- 양쪽 모두 앱이 멈추지 않는다.

## 5. 바깥 호출의 크기 (NFR10.352)

| 값 | 크기 |
|---|---|
| 입력 상한 | 40,000토큰. 최악 묶음 어림은 약 31,800이다. 사실 수 상한(스페이스 150·인텐트 80)은 U33·U34 그대로다 |
| 출력 상한 | 16,000토큰(thinking 포함) |
| 요청 본문 최대 | 약 75KB. 최악 묶음 71,050B에 지시문과 스키마를 더한 값이다. Bedrock의 20MB 한도보다 훨씬 작다 |
| 시간 제한 | 60초, 감시 65초 |
