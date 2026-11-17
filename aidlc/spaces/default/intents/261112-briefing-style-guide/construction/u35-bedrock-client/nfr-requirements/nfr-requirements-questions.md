# NFR 요구 질문 — U35 u35-bedrock-client

> 입력:
> - 이 단위의 기능 설계(검토 반영판)
>   - `rules.md` BR351~BR359
>   - `functional-spec.md`
>   - Assumptions: NFR 설계로 넘긴 항목
> - `inception/requirements-analysis/requirements.md`
>   - NFR1(시간 제한은 NFR Design), NFR7(의존 하나)
>   - NFR10(effort는 샘플 사실 묶음으로 실측), NFR12(실제 호출 1회)
>   - FR4.4 변경 메모
> - 팀 관행
>   - Code Style: 실행 의존은 허락한 것만, 이번 인텐트는 서버 전용 Bedrock 클라이언트 하나(Q1 A)
>   - Testing Posture: 실제 바깥 모델 호출 확인은 Build and Test의 요청자 승인 수동 1회(Q3 B)
> - 지금 코드: `src/server/u11-briefing/briefing/port.ts`
>   - `BRIEFING_TIMEOUT_MS` 60,000
>   - 가짜 설정 effort `low`, 출력 상한 2,000
>
> 시간·크기 목표 대부분은 이전 단위 값을 그대로 이어받는다. 요청자가 정해야 하는 것만 묻는다.

## Q1. 기본 effort와 시간 제한을 무엇으로 정할까요?

요구사항 NFR10은 "기본 effort는 샘플 사실 묶음으로 품질·비용을 실측해 정한다"고 적었습니다. 그런데 팀 관행은 실제 Bedrock 호출을 Build and Test의 수동 1회로 한정합니다. 두 문장이 부딪칩니다. 시간 제한(지금 60초)도 effort에 따라 달라집니다.

A. 문서 근거로 정하고 Build and Test 1회로 확인 (추천)
   - NFR 설계는 실제 호출 없이 정한다. 근거는 모델 문서와 사실 묶음 크기 실측(토큰 수 계산)이다.
   - Build and Test의 수동 1회에서 걸린 시간·토큰·결과를 보고, 맞지 않으면 그 자리에서 값을 고친다.
   - 시간 제한은 60초 그대로 시작한다.
B. NFR 설계에서 데모 사실 묶음으로 몇 번 실제 호출
   - effort 2~3가지를 각 1회씩 부른다.
   - 데이터는 데모 데이터뿐이지만, 호출마다 비용이 들고 요청자 승인과 전용 프로필 준비가 필요하다.
   - 실제 호출 1회 관행에 예외를 하나 더한다.
C. effort를 설정 화면에서 고르게 하고 기본값만 문서로
   - 입력란이 하나 는다(FD BR357.3 변경).
   - 기본값은 A처럼 정한다.
X. Other (please specify)

[Answer]: A

## Q2. 프로필 공급자가 별도 패키지면 직접 의존 둘째로 적어도 될까요?

설정의 프로필 하나에서만 자격 증명을 얻으려면(FD Q1 A, BR351.1) 그 프로필을 읽는 공급자를 클라이언트에 명시로 넘겨야 합니다. `@aws-sdk/client-bedrock-runtime`이라면 그 공급자는 `@aws-sdk/credential-provider-ini`(또는 묶음 `@aws-sdk/credential-providers`)에 있습니다. 이 패키지는 클라이언트의 기본 체인이 이미 가져오는 것이라 설치 트리에는 이미 들어 있습니다. 다만 `package.json`에 직접 적지 않고 가져오면 설치 방식에 따라 깨질 수 있습니다. 팀 관행은 "이번 인텐트는 서버 전용 Bedrock 클라이언트 하나"입니다.

A. 트리에 이미 있는 같은 판일 때만 둘째로 허락 (추천)
   - 조건 셋: 새로 설치되는 패키지 0개, 판은 클라이언트가 쓰는 것과 같음, 서버 전용(ESLint 경계·진입 금지 문자열)
   - NFR 설계가 이 조건을 실측해 기록한다. 조건을 못 맞추면 다시 묻는다.
B. 둘째 의존 없이 가능한 클라이언트만 고름
   - 명시 공급자를 패키지 하나로 해결하는 후보만 남긴다.
   - 두 후보 모두 안 되면 FD Q1 A(프로필 하나만)를 다시 연다.
C. 어떤 경우든 둘째 의존 허락
   - 트리에 없는 패키지가 새로 들어올 수 있다.
X. Other (please specify)

[Answer]: A
