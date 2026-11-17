# 관측 설계 — U35 u35-bedrock-client

> 입력: 이 단위 NFR 요구 `nfr-requirements/observability-requirements.md`(NFR2.361·2.362, NFR12.352), `security-requirements.md`(NFR2.359), 기능 설계 `functional-design/rules.md`(BR354.2, BR358.1), project.md Forbidden(바깥 모델 호출 로그에는 토큰 수·비용·결과 코드만), 지금 코드 `service.ts`의 `BriefingLog`·`logBriefing`.
>
> 로컬 앱이라 지표 수집·추적·경보·대시보드는 없다. 관측 수단은 pino 로그 줄이다. 줄의 모양은 `BriefingLog` 형 하나가 정한다. 그래서 필드를 잘못 넣으면 타입 검사에서 걸린다.

## OD-1. `briefing-job-done` 줄 (NFR2.361, NFR2.359)

```ts
| {
    readonly event: 'briefing-job-done';
    readonly scopeKind: BriefingScopeKind; readonly lang: BriefingLang; readonly key: string;
    readonly result: 'done' | 'failed'; readonly code: BriefingFailureCode | null;
    readonly dropped: number; readonly ms: number;
    readonly inputTokens: number | null;        // U35
    readonly outputTokens: number | null;       // U35
    readonly estimatedCostCents: number | null; // U35 (BR354)
  }
```

- **값.** 성공하면 응답의 사용량과 BR354.1 비용이다. 실패하면 포트 결과에 사용량이 있을 때만 숫자이고, 아니면 null이다. 보내기 전 실패, 시간 초과, 연결 실패가 null이 되는 경우다.
- **실패의 비용.** 실패에도 사용량이 있으면 같은 식으로 비용을 계산해 싣는다(BR354.2). 화면에는 싣지 않는다.
- **수준.** U33 그대로다. done은 info, failed는 warn이다.
- **싣지 않는 것.** `errorName`, 메시지, `stop_reason`, 프로필 이름, 리전, 모델 id다. 모델 id도 싣지 않는다. Forbidden 목록 밖이고, 키(해시)로 이미 캐시 항목과 이어진다.
- **판정 시험.** 키 목록이 위와 정확히 같은지 본다(`Object.keys` 정렬 비교). 원문 표본이 메시지·이름에 든 오류를 던지는 가짜 SDK를 쓰고, 로그 전체 JSON에 그 표본이 0건인지 본다.

## OD-2. 잘림 알기 (NFR2.362)

출력 상한으로 잘린 응답은 `code: 'invalid-output'`이다. 이때 `outputTokens`는 16,000이다(상한과 같음). 이 둘로 알 수 있으므로 새 필드를 두지 않는다.

## OD-3. 수동 1회의 기록 (NFR12.352)

Build and Test 기록 표의 칸과 원천은 다음과 같다.

| 칸 | 원천 |
|---|---|
| 모델, 리전 | 설정 화면 |
| 입력·출력 토큰, 추정 비용, 결과 코드, 버린 문장 수 | 이 로그 줄의 `inputTokens`·`outputTokens`·`estimatedCostCents`·`code`·`dropped` |
| 걸린 시간 | 같은 줄의 `ms` |
| 토큰 어림의 비 | 그 묶음의 `estimateTokens` 값 ÷ 실제 `inputTokens`. 1보다 작으면 어림식을 고친다(성능 설계 2절) |
| Bedrock 청구 비교 | 요청자가 AWS 청구 화면에서 읽은 값(성능 설계 3절) |

응답 원문, 사실 묶음, 프로필 이름은 적지 않는다.

## OD-4. 새 줄 없음

새 로그 줄 종류는 없다. 설정 거절은 기존 HTTP 오류 처리기의 400 줄이다. 클라이언트 불러오기 실패는 `briefing-job-done`의 `service-error`다. 깨진 설정 섹션은 `sections.ts`의 기존 warn 줄이다.
