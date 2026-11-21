<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-20T06:20:00Z — U30~U46 단위 시험 안내의 서로 다른 명령 124개와 프로젝트 전체 검사 열 개를 한 번씩 돌렸다. 단위 한정 `--coverage` 실행의 종료 1은 선택한 시험이 모두 통과하고 원인이 프로젝트 전체 80% 기준뿐일 때만 통과로 셌다. 경로별 기준에 걸린 실행(U35 소유 `settings/boundary.tsx`)은 실패로 셌다.
- 2026-11-20T06:20:00Z — 실제 Bedrock 1회 확인: 요청자가 1단계를 확인했다(e5e2fb23). 요청자가 최신 앱 화면에서 직접 부르고, 전용 최소 권한 프로필을 만들어 쓴다(10fb4b6c). 실제 데이터가 대화에 들어오지 않게 하는 길이다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-20T06:20:00Z — Loop-back 1(test-results.md). U42 설정 너비 e2e가 창 크기 변경 직후 넘침을 재서 흔들리고(실제 화면은 600px에서 넘침 없음), U35 소유 경로 `settings/boundary.tsx`가 소유 단위 실행에서 81.81%다(U42가 더한 실패-잊기 갈래에 시험 없음). 둘 다 U42 코드 생성에서 나와, 자율 모드 사다리 3단계대로 U42 코드 생성으로 되돌아간다. 기준 값과 소유 목록은 바꾸지 않는다.
- 2026-11-20T12:20:00Z — Loop-back 2(test-results.md). 요청자 지시(84053114)로 현재 CLI 계정에 전용 IAM 사용자 `atlas-briefing`(인라인 정책: README의 `bedrock:InvokeModel` 세 문장만)과 로컬 프로필을 만들었다. 4780번 앱을 최신 main으로 다시 띄우고, 요청자 지시로 프로필 설정·동의·켜기를 API로 했다. 요청자가 보내기 직전에 승인했다(ea11c499, 조직 전체 묶음). 실제 Bedrock은 답했지만 `invalid-output`이다. 요청 스키마에서 빠진 길이·개수 제한이 지시문에도 없어서다. U33 코드 생성으로 되돌아간다. 확인 호출이 화면의 [다시 시도]로 한 번 더 나갔다(사용 2/20).
- 2026-11-20T15:10:00Z — Loop-back 2 뒤 둘째 실제 호출(요청자 승인 3344a14a)이 `done`이었다(문장 13, 버림 1, 4,335·1,425토큰, 5센트). 3차 실행에서 130개 명령이 모두 통과했다(3,710개, e2e 264). 요청자가 캡처를 기준에 맞는다고 판정했다(7593564f). 이 단계에서 영어로 답한 적이 있어 요청자가 한국어로 말하라고 바로잡았다(3c9449e0). 그 뒤로는 한국어로만 썼다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-20T06:20:00Z — 요청자가 프로필 목록 메뉴를 원했지만 이번에는 지금 '프로필 이름' 칸으로 하고 메뉴는 deferred-backlog에 남겼다(요청자 A). 자격 증명 폴더를 읽는 새 기능이라 보안 설계가 필요하고, Build and Test 중에 넣으면 코드 생성과 전체 검증을 다시 열어야 하기 때문이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-20T15:10:00Z — 시연 태그 `v0.5.0`은 GitHub Actions가 결제 문제로 시작하지 못해 붙일 녹색 커밋이 없다. CI가 다시 돌면 마지막 커밋의 녹색을 확인하고 붙인다.
- 2026-11-20T15:10:00Z — 가짜 모델은 늘 출력 제한 안에서 답해, 실제 모델과의 차이(Loop-back 2)를 자동 시험이 잡지 못했다. 다음에는 가짜 모델에 제한을 넘는 답(긴 문장, 안건 6개 등)을 고르는 시험 전용 값을 두는 것을 검토한다.
