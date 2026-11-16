# 인프라 명세 — U34 u34-briefing-privacy

> 입력:
> - 이 단위의 NFR 설계: `construction/u34-briefing-privacy/nfr-design/` 아래 `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`(검토 반영판)
> - `inception/domain-design/components.md`(FactPackBuilder, BriefingService, BriefingVerifier, BriefingScreens, server-entry)
> - `construction/u34-briefing-privacy/functional-design/functional-spec.md`
> - `inception/contract-design/contract-summary.md`(C50 `pseudonymsKept?`, C55)
> - 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음, Bedrock은 서버에서만)
>
> 앱은 로컬 Node 프로세스 하나다(`npm start`). 클라우드 자원은 없다. 이 단위는 그 프로세스 안의 서버 코드와 화면 한 줄만 바꾼다.

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음 |
| 서버·API | Fastify 경로들 | 경로 그대로. GET·POST /briefings 응답의 `briefing`에 선택 필드 `pseudonymsKept`가 생긴다(C50) |
| 앱 데이터 폴더 | `briefings/` 캐시 항목(U33) | 쓰는 모양은 같다(가명 상태). 판 번호(`schemaVersion` 2, `PROMPT_VERSION` `u34-1`)가 바뀌어 새 키로 쓴다 |
| 서버 메모리 | U33 캐시 항목·작업 | 가명표 LRU 최대 400개, 바탕 이름 찾기 색인 하나. 끄면 사라진다(디스크에 쓰지 않음, ADR-006) |
| 브라우저 저장소 | 지금 키들 | 없음 |
| 화면 자리 | `SLOT_OWNERS` | 없음(브리핑 카드 안 한 줄) |
| 클라우드 자원·AWS 권한 | 없음 | 없음(실제 Bedrock 클라이언트는 U35) |
| 새 실행 의존 | — | 없음(`node:crypto`, `String.prototype.normalize`, 정규식 리터럴) |

## 2. 묶음과 청크

- **진입:** 기대 변화 0B, 판정선 +60B다(Node 22·24, NFR8.341). 기준은 코드 생성 첫 단계에서 잰다. U41 뒤 CI 실측은 704,755B다.
- **청크 `briefing`:** 안내 한 줄과 문구 한 쌍이 더해져 어림 +150B다. 지금 8,129B이고 한도는 16,384B다.
- 다른 지연 청크는 바뀌지 않는다. 서버 코드는 웹 묶음에 들어가지 않는다(ESLint: 웹은 u11-briefing 서버를 가져오지 않음).

## 3. 설정과 모드

- 새 환경 변수와 앱 설정 항목이 없다. 실명으로 보내는 스위치도 없다(BR347.5).
- 샘플 모드·실제 모드 모두 같은 가명·정리·오래됨 규칙이다. e2e는 U33의 가짜 클라이언트 경로(샘플 모드의 시험 전용 환경 변수)를 그대로 쓴다.
- 데모 데이터와 `demo/` 기록은 바뀌지 않는다. 원문 표본이 모자라 지어낸 원문을 쓰는 것은 시험 틀 안에서만이다.

## 4. 되돌리기

- `git revert <u34 작업 단위 커밋>`을 쓴다. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌린다. 기록 커밋의 상태 표시도 고친다. 이 방법은 다음 단위(U35·U36 등)가 `privacy.ts`·`people-door.ts`·`pseudonymsKept`를 쓰기 전까지만 맞다. 그 뒤에는 U34 직전 커밋을 체크아웃해 같은 실행 명령으로 띄운다. 직전 태그 `v0.4.0`은 마지막 수단이다.
- **캐시 호환(검토 Major 1 반영):** 판은 두 길로 키에 들어간다. `promptVersion`은 키 필드이고, `schemaVersion`은 사실 묶음 해시(`packHash`)를 거쳐 들어간다. 그래서 되돌린 U33 코드는 U34가 쓴 `u34-1` 항목을 적중시키지 않는다. 읽기는 경우에 따라 다르다.
  - **사람 사실이 든 항목:** U33 서버는 켤 때 캐시 폴더의 모든 파일을 `decodeEntry`로 읽는다. 이 항목의 근거 줄에 새 출처 `u4.events.humanDecisionsByPerson`이 있으면 U33 디코더가 받지 못한다. 그 항목은 `corrupt`로 거부되고, `briefing-cache-discarded` 로그 줄이 남으며, 파일이 바로 지워진다. 오류로 번지지 않고 앱은 그대로 뜬다.
  - **새 출처가 없는 `u34-1` 항목:** 디코드에 성공하지만 키가 달라 쓰이지 않는다. 보관 규칙(30일·200개·20 MiB)으로 지워진다.
  - **반대 방향:** U34 디코더는 U33 출처를 모두 받으므로 U33 항목을 읽는다. 키가 달라 적중하지 않고, 보관 규칙으로 지워진다(NFR6.345).
  - 되돌리면 U34 캐시 일부가 지워진다. 같은 내용을 다시 만들 때 한 번 더 부를 수 있지만, 기록이나 출처에는 영향이 없다. 가명표는 메모리에만 있어 남는 것이 없다.
- 되돌린 뒤에는 `npm run verify`를 돌리고, 푸시해 CI가 녹색인지 본다. 기록 커밋에 되돌린 까닭과 대상 커밋을 한 줄 남긴다. 실행 의존이 그대로라 `npm ci`를 다시 돌릴 필요는 없다.

## 5. 비용

클라우드 비용이 없다. 자동 시험과 CI는 바깥 모델을 부르지 않는다. 사람 사실이 더해져도 사실 수 상한이 그대로라, 나중 실제 호출의 입력 토큰 최대치도 그대로다(NFR10.341).
