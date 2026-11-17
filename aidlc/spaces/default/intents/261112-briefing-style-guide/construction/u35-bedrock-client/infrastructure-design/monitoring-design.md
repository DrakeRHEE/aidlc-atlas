# 모니터링 설계 — U35 u35-bedrock-client

> 입력: 이 단위 NFR 설계 `observability-design.md`(OD-1~OD-4), `security-design.md`(SD-5·SD-6), `reliability-design.md`(RD-1~RD-7), `logical-components.md`, `functional-design/functional-spec.md`, 계약 C50·C54, project.md Forbidden(바깥 모델 호출 로그에는 토큰 수·비용·결과 코드만).
>
> 로컬 앱이라 CloudWatch 경보·대시보드·추적은 두지 않는다. 앱 쪽 관측은 pino 로그와 화면이다. AWS 쪽 관측(CloudTrail, Bedrock 호출 로깅)은 요청자 계정의 설정이다. 앱은 그것을 켜거나 바꾸지 않는다.

| 볼 것 | 어디서 | 무엇이 보이나 | 무엇이 보이지 않나 |
|---|---|---|---|
| 호출 결과(NFR2.361, NFR2.359) | 로그 `briefing-job-done`(info/warn) | 범위 종류·언어·키 해시·결과·코드·버린 수·걸린 시간·입력·출력 토큰·추정 센트(OD-1) | 오류 이름·메시지·멈춘 까닭·프로필·리전·모델 id·사실 묶음·응답 |
| 잘림(NFR2.362) | 같은 줄 | `invalid-output` + `outputTokens` 16,000(OD-2) | 따로 된 필드 |
| 자격 증명 문제 | 화면 실패 카드 | `credentials` 안내와 설정 링크(BR357.2) | 원인 글 |
| 권한·리전·모델 접근 문제 | 화면 실패 카드 | `service-error` 안내와, 권한·모델 접근·리전 확인 한 줄 | 서비스의 오류 종류 이름 |
| 시간 초과 | 화면, 로그 | `timeout`, `ms` ≈ 60,000 | — |
| 설정 저장 거절 | 화면 필드 오류, HTTP 400 줄 | 필드와 이유 | 거절한 값 |
| 깨진 설정 섹션 | `sections.ts` warn 줄, 보관 파일 `briefing.broken-<UTC>.json` | 보관 파일 이름 | 내용 |
| 실제 호출 수·비용(계정 쪽) | 요청자의 AWS 청구·CloudTrail(앱 밖) | 실제 청구 | — |
| 수동 1회 기록(NFR12.352) | Build and Test 기록 표(OD-3) | 모델·리전·토큰·추정 비용·코드·버린 수·시간·어림 비·청구 비교 | 응답 원문, 사실 묶음 |

**판정 시험.**
- 로그 키 목록 시험과 원문 표본 0건 시험(OD-1)
- 화면의 다섯 코드 문구 시험과 axe 두 테마(NFR3.351)
- 실제 SDK 시험(SD-8 (3))이 실패 경로의 코드를 단언한다. 이 시험은 자동이며 CI에서 돈다.
