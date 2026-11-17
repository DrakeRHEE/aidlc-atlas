# 기술 선택 — U35 u35-bedrock-client

> 입력:
> - 이 단위 기능 설계: `functional-design/{functional-spec,rules}.md`(BR351~BR359, NFR 설계 입구 조건 둘), `nfr-requirements-questions.md`(Q1 A, Q2 A)
> - `inception/requirements-analysis/requirements.md`: NFR4, NFR5, NFR7, NFR9, NFR10, NFR11
> - 코드 지식 기반 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`: TypeScript, Node 22·24, Fastify, React + Cloudscape, Vitest, Playwright
> - 팀 관행
>   - 실행 의존은 허락한 것만, 이번 인텐트는 서버 전용 Bedrock 클라이언트 하나(Q1 A). 공급자 패키지는 이 단위 Q2 A의 조건으로만 둘째다.
>   - `npm audit` high 이상 0건, moderate 이하는 개수·이름 기록(Q2 A)
>   - 경계는 `eslint.config.js`, 새 코드는 `u<n>-<이름>` 폴더, PATH_TARGETS는 손으로 늘림

## 1. 의존

| ID | 결정 | 근거 |
|---|---|---|
| NFR7.351 | 새 실행 의존은 서버 전용 Bedrock 클라이언트 하나다. 후보는 `@anthropic-ai/bedrock-sdk`(Mantle 클라이언트)와 `@aws-sdk/client-bedrock-runtime`이다. NFR 설계가 실제 패키지 코드를 읽고 재서 하나로 정한다. 기준은 아래 표의 일곱이다. (1)~(6)은 필수이고, 하나라도 못 맞추면 탈락이다. (7)은 비교 기준이다(검토 Minor). | NFR7, unit-of-work U35 메모. 기록은 NFR 설계의 표 하나(후보 × 기준 일곱, 근거 파일·줄) |
| NFR7.352 | 프로필 공급자가 별도 패키지면 직접 의존 둘째로 적는다. 조건은 셋이다(Q2 A). (1) 새로 설치되는 패키지 0개다. 고른 클라이언트의 설치 트리에 이미 있어야 한다. (2) 판은 클라이언트가 쓰는 것과 같다. (3) 서버 전용이다(NFR2.357). NFR 설계가 설치 전·후 `npm ls`와 `package-lock.json` 차이로 조건을 확인해 적는다. 하나라도 못 맞추면 요청자에게 다시 묻는다. | 이 단위 Q2 A |
| NFR7.353 | `package.json`에는 다른 실행 의존과 같은 판 표기를 쓴다. `package-lock.json`은 함께 커밋한다. 설치 뒤 `npm audit --audit-level=high`가 0건이다. moderate 이하는 개수·이름을 NFR 설계와 Build and Test 기록에 적는다. CI의 audit 단계는 바꾸지 않는다. | 팀 관행 Q1 A·Q2 A, `.github/workflows/ci.yml` |
| NFR7.354 | 새 개발 의존은 없다. 가짜 SDK는 시험 파일 안의 함수다. 토큰 수 세기(NFR10.352)는 새 패키지 없이 한다. 방법은 글자 수 어림이나, 고른 클라이언트에 이미 있는 기능이다. | `devDependencies` 그대로 |

**NFR7.351의 선택 기준**

| 기준 | 종류 | 맞추는 조건 |
|---|---|---|
| (1) 입구 조건 BR351.1 | 필수 | 명시 공급자를 받고, 토큰 인증과 엔드포인트 환경 변수를 끌 수 있다 |
| (2) 입구 조건 BR352.2 | 필수 | 모델 id 꼴, 기본 모델 `global.anthropic.claude-opus-5-5`, 권한 `bedrock:InvokeModel` 하나를 그대로 받는다. 두 후보가 모두 못 맞추면 FD를 다시 연다 |
| (3) 요청 필드 | 필수 | 구조화 출력(JSON 스키마)과 effort를 요청에 실을 수 있다. 문서나 타입에 그 필드가 있어야 한다 |
| (4) 중지 | 필수 | 중지 신호(`AbortSignal`)를 받아 진행 중인 요청을 끊는다 |
| (5) 다시 보내기 | 필수 | SDK의 다시 보내기를 끄거나 1회로 둘 수 있다(NFR10.351) |
| (6) 보안 검사 | 필수 | 설치 뒤 `npm audit` high 이상이 0건이다 |
| (7) 크기 | 비교 | 설치 크기와 새로 들어오는 패키지 수. 필수 여섯을 둘 다 맞출 때만 적은 쪽을 고른다. 숫자는 설치 전·후 `npm ls --all` 수와 `node_modules` 크기로 잰다 |

## 2. 값의 원천

| ID | 결정 | 근거 |
|---|---|---|
| NFR10.354 | 기본 effort, 입력·출력 토큰 상한, 시간 제한(60초로 시작)은 실제 호출 없이 정한다(Q1 A). 근거는 모델 문서와 사실 묶음 토큰 실측이다. Build and Test 1회로 확인한다. | 이 단위 Q1 A, 팀 관행 Q3 B |
| NFR10.355 | 단가 표의 원천은 공개 가격 문서이고, 확인한 날(`asOf`)을 함께 적는다. 앱은 실행 중에 가격 API를 부르지 않는다. 바깥 호출은 Bedrock 호출 하나뿐이다. 접두별 단가 차이(지역 추론 프로필 할증)를 줄로 담을지는 NFR 설계가 원천을 보고 정한다(BR354.1). 모델 이름 표의 id는 참고 자료 1.1의 Claude 추론 프로필이다(BR356.1). | 서버 바깥 호출 경계(ESLint), BR354.1·BR356.1 |

## 3. 코드 자리와 시험

| ID | 결정 | 근거 |
|---|---|---|
| NFR11.351 | 서버 코드의 자리는 `src/server/u11-briefing/` 안이다. SDK를 가져오는 파일은 `briefing/bedrock-client.ts` 하나다. 오류 이름 → 코드 대응, 비용 계산, 설정 꼴 검사, 모델 이름·단가 표는 순수 파일로 둔다. 순수 파일은 시계·파일·네트워크가 없다(ESLint briefing pure 블록). 설정 저장소는 app-settings 섹션 `briefing`을 쓴다. 웹 코드는 `src/web/u11-briefing/` 안에 두고, web-u2는 문 파일 하나만 가져온다(BR357.3). 경계 메시지 수가 바뀌면 그 수와 이유를 코드 요약에 적는다. | NFR11, 팀 관행 Q10 A |
| NFR9.352 | 새 순수 파일은 경로별 95% 이상이고, 소유는 U35다. PATH_TARGETS와 그 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`)을 함께 고친다. `bedrock-client.ts`는 순수 파일이 아니다. 그래도 가짜 SDK 시험으로 줄 95% 이상을 목표로 한다. 경로 목표에 넣을지는 NFR 설계가 정한다. 시간 시험 파일은 더하지 않는다. perf는 10파일 그대로다. | NFR9, 팀 관행 Testing Posture |
| NFR4.351 | 새 문구는 모두 ko·en 쌍이다. 비용 표기 둘(추정, 비용 모름), 자격 증명 안내와 링크, 서비스 오류 한 줄, 설정 부분(제목·입력란 셋·안내·오류 다섯·저장됨), 샘플 모드 한 줄이다. 모델 이름은 고유 이름이라 두 언어가 같다. | 문구 쌍 시험 |
| NFR5.352 | 계약은 더하기만 한다. C50 `estimatedCostCents`(정수 또는 null)는 계약에 이미 있다. C53 경로는 새로 생긴다. C54는 실제 구현이 들어오고, `describeRecipient`의 `crossRegion`이 채워진다. `*_REQUIRED_FIELDS`는 그대로다. | 계약 불변 시험 |
