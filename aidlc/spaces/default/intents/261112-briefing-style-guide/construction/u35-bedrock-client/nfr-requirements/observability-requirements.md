# 관측 요구 — U35 u35-bedrock-client

> 입력:
> - 이 단위 기능 설계: `functional-design/rules.md`(BR354.2, BR358.1)
> - `inception/requirements-analysis/requirements.md`: FR4.6, NFR12
> - project.md Forbidden: 바깥 모델 호출 로그에는 토큰 수·비용·결과 코드만
> - 지금 코드 `src/server/u11-briefing/briefing/service.ts`(`logBriefing`, 줄 종류는 `BriefingLog` 하나의 형)
>
> 로컬 앱이라 지표 수집·경보·대시보드는 없다. 관측은 pino 로그 줄 하나다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.361 | 모든 생성 작업은 끝날 때 `briefing-job-done` 줄을 하나 남긴다. 성공·실패·시간 초과가 모두 여기에 든다. 그 줄에 `inputTokens`·`outputTokens`·`estimatedCostCents`(숫자 또는 null)를 싣는다. 모르면 null이다. 예를 들어 보내기 전 실패, 사용량 없는 실패가 그렇다. 새 줄 종류는 없고, 수준(info·warn)은 U33 그대로다. 필드의 금지 목록은 NFR2.359다. | 로그 시험: 다섯 코드와 성공 각각에 줄 하나, 키 목록 일치, 숫자 또는 null |
| NFR2.362 | 출력 상한으로 잘린 응답은 `invalid-output` 줄의 `outputTokens`가 상한과 같은 것으로 알 수 있다(BR353.1). 멈춘 까닭은 싣지 않는다. | 로그 시험: 잘린 응답 → 코드 `invalid-output`, `outputTokens` = 상한 |
| NFR12.352 | Build and Test의 수동 1회 기록에 남길 값은 여섯이다. 모델·리전·토큰 수·추정 비용·결과 코드·버린 문장 수다. 토큰 수·비용·코드·버린 수는 이 로그 줄에서 읽는다. 모델·리전은 설정 화면에서 읽는다. 응답 원문과 사실 묶음은 기록하지 않는다. | Build and Test 기록 |
