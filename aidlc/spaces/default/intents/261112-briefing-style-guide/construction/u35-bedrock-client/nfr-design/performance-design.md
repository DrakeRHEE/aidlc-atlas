# 성능 설계 — U35 u35-bedrock-client

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/performance-requirements.md`(NFR1.351~1.354, NFR8.351~8.354, NFR10.351~10.353, 검토 반영판), `tech-stack-decisions.md`(NFR7.351~7.354, NFR10.354~10.355)
> - 기능 설계 `functional-design/functional-spec.md`, `rules.md`(BR352·BR354)
> - `inception/contract-design/contract-summary.md`(C50·C53·C54)
> - 실측(2026-11-17, 이 단계)
>   - 사실 묶음 크기: 임시 측정 스크립트 `.aidlc-scratch/measure-pack.mts`로 `buildFactPack`과 U33 시험 입력(`tests/u33-briefing-thread/fixtures/packs.ts`)을 써서 쟀다. 커밋하지 않는다.
>   - 의존: `npm install --dry-run`(프로젝트, 바뀐 파일 없음)과 `.aidlc-scratch/dep-probe-*`의 lock 전용 해석·`npm audit`
> - 모델 문서: Anthropic 문서 "Claude on Amazon Bedrock (bedrock-runtime)", "Claude in Amazon Bedrock (bedrock-mantle)", "Pricing"(2026-11-17 확인), claude-api 참조(Opus 5.5: thinking 끌 수 없음, effort 기본 `medium`, 구조화 출력 지원)

## 1. 바깥 호출의 값 (NFR10.351~10.355, Q1 A)

실제 호출 없이 정했다(Q1 A). Build and Test의 수동 1회에서 걸린 시간·토큰을 보고, 맞지 않으면 그 자리에서 요청자와 고친다.

| 값 | 정한 값 | 근거 |
|---|---|---|
| 모델 | 설정 값(기본 `global.anthropic.claude-opus-5-5`) | FD BR355.1, NFR10 |
| effort | `medium`, 늘 명시 | Opus 5.5는 thinking을 끌 수 없고 깊이는 effort로만 정한다. 기본도 `medium`이다. 브리핑은 사실 묶음 요약이라 코딩·긴 작업처럼 높은 effort의 이득이 크지 않다. 숫자 정확도는 BriefingVerifier(U33)가 따로 지킨다. 그래서 문서가 권하는 절약 단계인 `medium`을 쓴다. `low`는 Build and Test에서 품질을 본 뒤에만 고려한다 |
| thinking | 보내지 않음(모델 기본 adaptive) | Opus 5.5에서 `disabled`와 `budget_tokens`는 400이다 |
| 출력 토큰 상한 `maxOutputTokens` | 16,000 | 보이는 출력의 최대는 약 4,500토큰이다. 셈은 문장 14개(요약 1 + 항목 5 + 특이점 5 + 결정 3) × 200자다. 한글을 글자당 1.5토큰으로 셌다. 그 밖에 thinking이 같은 상한 안에서 쓴다. 비스트리밍 요청의 권장값(약 16,000)을 넘지 않는다 |
| 입력 토큰 상한 `maxInputTokens` | 40,000 | 표 2의 최악 묶음 어림 약 32,600토큰에 여유 1.2배를 둔 값이다. 보내기 전 검사는 U36이다. U36은 같은 어림 함수 `estimateTokens`를 쓴다 |
| 시간 제한 `timeoutMs` | 60,000(U33 그대로) | Q1 A. 감시 타이머는 65초다 |
| 다시 보내기 | 0회(`maxAttempts: 1`) | NFR10.351. 환경 변수 `AWS_MAX_ATTEMPTS`보다 명시 설정이 앞선다 |
| 연결 제한 | 5,000ms(`connectionTimeout`) | 연결을 못 하면 신호가 살아 있으므로 `service-error`(네트워크)다(BR353.1) |

**한 번의 비용 어림.** 원천은 Anthropic 가격표 2026-11-17이고, Opus 5.5는 $4 / $20 per MTok이다(표 3).
- 보통: 입력 8,000 + 출력 5,000 → $0.032 + $0.100 → 약 14센트
- 최악: 입력 40,000 + 출력 16,000 → $0.16 + $0.32 → 48센트
- 횟수 상한(U36)이 이 최악값으로 기간 비용을 묶는다.

## 2. 사실 묶음 토큰 실측 (NFR10.352)

| 묶음 | 사실 수 | 글자 수 | UTF-8 바이트 | 토큰 어림 |
|---|---|---|---|---|
| 스페이스, 행 200·특이점 40, 라벨은 짧은 영문 | 148 | 24,138 | 24,138 | 약 8,050 |
| 스페이스, 행 200·특이점 40, 라벨 모두 한글 110자(최악) | 148 | 38,490 | 71,050 | 약 31,800 |
| 인텐트, 특이점 40, 라벨 모두 한글 110자 | 80 | 20,818 | 38,418 | 약 13,200 |
| 고정 지시문(`BRIEFING_INSTRUCTIONS`) | - | 895 | 903 | 약 300 |
| 출력 스키마(`OUTPUT_SCHEMA`) | - | 1,503 | 1,503 | 약 500 |

- **어림식 `estimateTokens`.** ASCII 글자 수 ÷ 3에, 그 밖의 글자 수 × 1.5를 더하고 올림한다. 한글은 1글자 1~1.5토큰, JSON·영문은 3~4글자 1토큰이라 보수적으로 잡았다. 실제 토큰 세기 API는 부르지 않는다. 그러려면 바깥 호출이 하나 더 늘고 권한도 하나 더 필요하다.
- **최악 입력.** 묶음 31,823 + 지시문 300 + 스키마 500 ≈ 32,600이다. 상한 40,000 안이다.
- **판정 시험.** 코드 생성의 순수 시험이 같은 입력으로 `estimateTokens(JSON) ≤ 40,000`을 단언한다. 측정 스크립트를 시험으로 옮기고 스크립트는 지운다.
- **어림식의 한계.** 이 식은 Opus 5.5 토크나이저로 확인하지 않았다(검토 Minor). Build and Test의 수동 1회에서 실제 `inputTokens`를 같은 묶음의 `estimateTokens` 값과 나란히 적는다. 실제가 어림보다 크면 그 자리에서 식의 배수를 고친다(관측 설계 OD-3).

## 3. 단가 표 (NFR10.355, BR354.1)

- **원천.** Anthropic "Pricing" 문서의 기본 단가다(`asOf` 2026-11-17).
- **이 표가 Bedrock 청구와 다를 수 있는 까닭.** Bedrock 단가는 AWS가 따로 정한다. AWS 가격 페이지는 Claude 표를 가져오지 못했다. 그래서 화면은 늘 '추정'이다. Build and Test의 수동 1회 때 요청자가 Bedrock 청구 화면과 비교해 기록한다.
- **접두별 할증.**
  - `global.`과 접두 없는 id는 기본값이다.
  - 지역·지리 접두(`us.`·`eu.`·`jp.`·`au.`·`apac.`·`ca.`·`us-gov.`)는 1.1배다. 근거는 Anthropic 문서의 "regional and multi-region endpoints include a 10 percent premium"과 AWS 문서의 "global ... save approximately 10%"다.
  - 표는 기준 id 한 줄에 배수 규칙 하나로 둔다.

| 기준 id | 이름(BR356.1) | 입력 $/MTok | 출력 $/MTok |
|---|---|---|---|
| `anthropic.claude-opus-5-5` | Claude Opus 5.5 | 4 | 20 |
| `anthropic.claude-opus-5` | Claude Opus 5 | 5 | 25 |
| `anthropic.claude-opus-4-8` | Claude Opus 4.8 | 5 | 25 |
| `anthropic.claude-sonnet-5-5` | Claude Sonnet 5.5 | 2 | 10 |
| `anthropic.claude-sonnet-5` | Claude Sonnet 5 | 2 | 10 |
| `anthropic.claude-haiku-5-5` | Claude Haiku 5.5 | 0.10 | 0.50 |
| `anthropic.claude-fable-5-1` | Claude Fable 5.1 | 10 | 50 |

- Haiku 5.5의 10만 토큰 넘는 입력 단가($0.50/$2.50)는 표에 두지 않는다. 입력 상한이 40,000이라 닿지 않는다.
- 표에 없는 id는 이름 대신 id를 보이고, 비용은 null('비용 모름')이다.
- 계산은 정수 연산이다. 백만분의 1센트 단위로 곱한 뒤 올린다. 그래서 부동소수 오차가 올림을 흔들지 않는다.

## 4. 서버 시간 (NFR1.351~1.354)

| 경로 | 설계 | 판정 |
|---|---|---|
| GET·POST /briefings | 설정은 `BriefingSettingsStore`의 메모리 사본에서 읽는다. 시작 때 섹션을 한 번 읽고, PUT이 성공하면 사본을 바꾼다. 비용 계산은 정수 곱셈 둘과 표 찾기 하나다 | U33 perf 녹색, 세는 가짜 섹션 저장소로 `read` 0회 |
| 첫 `generate` | `real-port.ts`가 주입받은 불러오기 함수로 `bedrock-client.ts`를 처음 한 번 동적 가져오기 한다. 약속(Promise)을 기억해 둘째부터는 다시 읽지 않는다. 가져오기에 실패하면 기억을 지우고 `service-error`(이름 `BriefingClientLoadError`)다 | 세는 불러오기 함수: 0 → 1 → 1 |
| GET·PUT /briefings/settings | 메모리 읽기, 원자적 쓰기 한 번 | 라우트 시험. perf 파일은 10개 그대로 |

## 5. 묶음 크기 (NFR8.351~8.354)

**진입.** 판정선은 +300B다. 진입에 드는 것은 셋뿐이다.
- 문 파일 `src/web/u11-briefing/settings/boundary.tsx`: `BriefingSettingsPlace`, U30 `LazyPlace` 감싸기
- `SettingsPage.tsx`의 import 한 줄과 자리 한 줄
- 문구 키는 청크에 둔다(`bundlesOf` 지연 문구)

기대값은 +150~300B다. 넘으면 다음 순서로 줄인다. (1) 자리 test id와 문구를 청크로 옮긴다. (2) 문 파일이 공용 `LazyPlace`만 쓰게 줄인다. 그래도 넘으면 요청자에게 묻는다.

**`briefing` 청크.** 한도 16,384B, 지금 8,258B다. 더하는 것은 카드 머리 비용·이름, 모델 이름 표, 자격 증명 링크, 서비스 오류 한 줄이다. 어림은 +500~800B다. 모델 이름 표는 웹이 쓰는 이름만 담은 작은 사본이 아니다. `src/shared/briefing-models.ts` 순수 파일 하나를 서버와 웹이 함께 가져온다(`logical-components.md` LC-4). 웹에서는 두 청크만 가져오고 진입은 가져오지 않는다. 그래서 두 표가 어긋나지 않는다.

**새 청크 `briefing-settings`.**
- 한도는 4,096B로 시작한다(`read-settings` 선례).
- 담기는 것: 입력란 셋(Input 둘, Autosuggest 하나), 안내, 필드 오류, [저장]
- Autosuggest는 U3 `SearchBox`가 진입에서 이미 쓴다. 그래서 청크에 다시 들어가지 않는다. 첫 빌드에서 확인한다.
- 어림은 2~3KB다.
- `scripts/check-bundle.mjs`에 상수 `BRIEFING_SETTINGS_CHUNK`·`BRIEFING_SETTINGS_LIMIT_BYTES`를 두고 `CHART_CHUNKS`에 더한다.

**서버 전용 표지(NFR8.352).**
- check-bundle에 `checkServerOnlyTexts`와 목록 `SERVER_ONLY_TEXTS`를 더한다. 빌드가 낸 모든 `.js`를 훑어 표지 글자가 0건인지 본다. 진입, 지연 청크, Vite가 만든 공용 청크가 모두 든다.
- 기존 `ENTRY_FORBIDDEN_TEXTS`·`checkEntryTexts`는 맡는 일이 다르다. 진입에만 있으면 안 되는 글자, 지금은 색 토큰 표를 본다. 그대로 둔다(검토 Minor).
- `src/shared/briefing-models.ts`를 두 지연 청크가 함께 쓰면, Vite가 공용 청크로 뺄 수 있다. 그래도 그 파일은 진입이 가져오지 않는다. 두 경로 크기(`lazyPathGzipBytes`)에는 공용 청크가 각각 들어간다. 진입 판정에는 들지 않는다. 코드 생성 첫 빌드에서 진입 파일 목록에 그 청크가 없는지 확인한다.
- 표지는 두 패키지가 압축 뒤에도 남기는 글자 상수다. 후보는 `AmazonBedrockFrontendService`(클라이언트의 서비스 이름)와 `credential_process`(프로필 공급자가 읽는 설정 키)다. 이 후보는 아직 확인하지 않았다.
- 코드 생성은 설치 직후 두 패키지의 `dist-cjs`에서 grep으로 각 표지가 있는지 확인한다. 지금 웹 빌드에서 0건임도 확인한 뒤 목록에 고정한다. 없으면 같은 방식으로 다른 글자를 고르고, 고른 글자와 근거 파일을 코드 요약에 적는다.
- 화면 문구 `bedrock:InvokeModel`과 부딪치지 않게, `InvokeModel` 같은 짧은 글자는 표지로 쓰지 않는다.
