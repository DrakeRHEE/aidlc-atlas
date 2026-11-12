# 설계 결정 기록 (ADR) — 상황 브리핑과 화면 스타일 규격

> 입력: `components.md`, `domain-design-questions.md`(Q1~Q4 모두 A), `inception/requirements-analysis/requirements.md`(FR1~FR13, NFR2·NFR5·NFR7·NFR8·NFR9·NFR11), `inception/user-stories/stories.md`, `inception/refined-mockups/interaction-spec.md`(검사 순서 1.5), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`·`component-inventory.md`, 확정 팀 관행 `inception/practices-discovery/team-practices.md`.
>
> 날짜는 모두 2026-11-12이고, 상태는 이 단계의 승인으로 Accepted가 된다. 보안·규정 영향은 결정마다 적는다(inception 규칙).

| ADR | 제목 | 상태 |
|---|---|---|
| ADR-001 | 특이점·브리핑을 새 단위 폴더 u11-briefing에 둔다 | Accepted |
| ADR-002 | 새 서버 구성 요소를 여섯으로 나눈다 | Accepted |
| ADR-003 | 바깥 모델 호출은 BedrockGateway 포트 하나로만 한다 | Accepted |
| ADR-004 | 설정·동의·횟수는 섹션, 캐시는 항목별 파일 폴더 | Accepted |
| ADR-005 | 브리핑 캐시 키에 snapshotId를 넣지 않는다 | Accepted |
| ADR-006 | 가명표는 서버 메모리에만, 실명 되돌리기는 서버가 응답 직전에 | Accepted |
| ADR-007 | 화면 전달은 자리 등록, 설정 부분만 직접 배치 | Accepted |
| ADR-008 | 오래됨과 마지막 정상 데이터는 reread-manager·snapshot이 맡는다 | Accepted |
| ADR-009 | 공통 헬퍼와 스타일 규격은 새 구성 요소 없이 기존 자리에 둔다 | Accepted |

## ADR-001: 특이점·브리핑을 새 단위 폴더 u11-briefing에 둔다

### Status: Accepted

### Context
특이점은 U3·U4·U5·U9의 문과 스냅샷을 읽고, 브리핑의 사실 묶음은 여기에 U6·U10을 더한다(FR2.1). 서버 단위는 앞 번호 단위의 문만 쓸 수 있고, 반대 방향 가져오기는 ESLint로 막혀 있다(architecture "의존 방향"). 팀 관행은 새 코드를 `u<n>-<이름>` 폴더에 두고, 바깥 모델 클라이언트를 전용 모듈 한 곳에 가둔다(Q5 A, Q10 A).

### Decision
`src/server/u11-briefing/`와 `src/web/u11-briefing/`를 새로 만든다. AnomalyDetector, FactPackBuilder, BriefingVerifier, BedrockGateway, BriefingService, BriefingSettingsStore가 서버 쪽, BriefingScreens(AnomalyApiReader 포함)가 화면 쪽이다(Q1 A).

### Consequences
- (+) U3~U10 문을 모두 쓰면서 의존 방향 규칙을 지킨다. 가장 뒤 번호라 다른 단위가 이것을 가져올 일이 없다.
- (+) 바깥 모델 의존과 경계 규칙("Bedrock SDK는 `u11-briefing/` 안 한 파일에서만")이 한 폴더로 단순해진다.
- (−) 폴더 번호(u11)와 작업 단위 번호(U30 이후)가 다르다. 지금도 폴더 번호는 첫 인텐트의 단위 번호라 같은 종류의 어긋남이다.
- (−) `vitest.config.ts`의 PATH_TARGETS와 `vite.config.ts` 청크 목록, ESLint 경계에 새 항목을 손으로 더해야 한다(팀 관행 그대로).
- 보안: 바깥 전송 코드가 한 폴더에 모여 검토 범위가 분명해진다.

### Alternatives Rejected
- **특이점은 u8, 브리핑은 u11(Q1 B)**: U8이 U9보다 앞 번호라 추적 끊김을 읽으면 의존 방향을 깬다. U8을 뒤로 옮기는 것은 범위 밖 재구성이다(코드 리뷰 3장).
- **둘 다 u10 안(Q1 C)**: 방향은 맞지만 가치 지표 단위에 바깥 모델 연결이 섞여 U10이 커지고, 경계 규칙이 폴더 안쪽 예외가 된다.

## ADR-002: 새 서버 구성 요소를 여섯으로 나눈다

### Status: Accepted

### Context
순수 파일 셋(특이점 판정 FR1.6, 사실 묶음 FR2.5, 응답 검증 FR3.3)에 경로별 95% 목표가 걸린다. 브리핑이 꺼져도 특이점은 보여야 한다(FR1.4). 생성 요청에는 검사 순서·동시 요청 합치기·횟수·로그 규칙이 걸린다. 기존 앱은 판정 규칙을 순수 파일로 떼고 문 파일이 입력을 모아 부르는 모양이다(`u6 adoption/judge.ts`, `u9 trace-state.ts`).

### Decision
AnomalyDetector, FactPackBuilder(순수), BriefingVerifier(순수), BedrockGateway(어댑터), BriefingService(조립·입출력), BriefingSettingsStore(설정·동의) 여섯으로 나눈다(Q2 A). 의존은 BriefingService → 나머지 다섯이고, AnomalyDetector는 브리핑 쪽을 모른다.

### Consequences
- (+) 순수 셋의 95% 목표 소유가 분명하다. 각 순수 파일은 입력값만으로 시험한다.
- (+) 브리핑을 꺼도, Bedrock이 실패해도 특이점 경로는 영향이 없다(NFR6).
- (+) BriefingService 한 곳에 검사 순서가 모여, 횟수 셈과 캐시 적중 규칙이 흩어지지 않는다.
- (−) 파일과 경계 규칙이 늘어난다. 작업 단위 나누기(Units Generation)에서 묶음을 정해야 한다.
- 보안: 바깥으로 나가는 데이터의 모양(FactPackBuilder)과 바깥 호출(BedrockGateway)이 서로 다른 구성 요소라, 원문 금지·가명 시험과 호출 경계 시험을 따로 증명할 수 있다.

### Alternatives Rejected
- **셋(Q2 B — AnomalyDetector, BriefingService, BedrockGateway)**: 사실 묶음·검증·설정이 서비스 안 파일이 되어, 순수성과 경계가 파일 수준 약속으로만 남는다.
- **둘(Q2 C — AnomalyDetector, Briefing)**: 바깥 모델 클라이언트를 가두는 경계가 구성 요소 안쪽 규칙이 되어, 팀 관행 Q5 A의 "전용 모듈 한 곳"을 도구로 강제하기 어렵다.

## ADR-003: 바깥 모델 호출은 BedrockGateway 포트 하나로만 한다

### Status: Accepted

### Context
앱이 처음으로 바깥 모델을 부른다. 지금 서버의 바깥 네트워크 호출은 Git 동기화뿐이고, 다른 단위의 `fetch`·`XMLHttpRequest`·`WebSocket`은 ESLint로 막혀 있다(team.md Code Style). 자동 시험과 CI는 바깥 모델을 부르지 않는다(팀 관행 Q5 A, NFR9). 클라이언트는 `@anthropic-ai/bedrock-sdk` Mantle과 `@aws-sdk/client-bedrock-runtime` 가운데 NFR Design이 실측해 고른다(NFR7). 자격 증명은 SDK 기본 체인, 설정에는 프로필 이름·리전만 둔다(FR4.4).

### Decision
BedrockGateway가 포트(인터페이스)와 실제 구현을 가진다. SDK를 가져오는 곳은 실제 구현 파일 하나이고, 다른 곳의 가져오기는 `eslint.config.js` 경계에서 실패한다. BriefingService는 포트만 알고, 단위·통합·e2e 시험은 가짜 구현을 쓴다. 던져진 오류는 이름·코드로만 바꾸어 위로 넘긴다. 서버 전용 의존이 진입 묶음에 들어가지 않도록 `checkEntryTexts` 금지 문자열에 클라이언트 식별 문자열을 더한다.

### Consequences
- (+) 클라이언트를 바꿔도(NFR Design 결과) 한 파일만 바뀐다.
- (+) 시험이 바깥을 부르지 않는 것을 사람의 기억이 아니라 도구가 강제한다.
- (+) 오류 메시지에 원문이 섞여도 로그로 새지 않는다(FR4.6).
- (−) 포트 모양(요청·응답·결과 코드)을 Contract Design에서 정해야 하고, 가짜 구현을 시험 쪽에서 유지해야 한다.
- 보안: 자격 증명 값은 앱이 저장하지 않고 SDK 체인이 얻는다. 관리자 권한 기본 프로필을 쓰지 않도록 README가 안내한다(FR4.7). CSP `connect-src`는 바꾸지 않는다(브라우저는 바깥을 부르지 않음).

### Alternatives Rejected
- **BriefingService 안에서 SDK를 바로 부름**: 시험에서 가짜로 바꾸려면 모듈 가로채기가 필요하고, 경계 규칙을 파일 단위로 따로 걸어야 한다.
- **공유 모듈(`src/shared`)에 클라이언트**: 화면 쪽에서 가져올 수 있는 자리라 진입 묶음 위험과 CSP 위험이 생긴다.

## ADR-004: 설정·동의·횟수는 섹션, 캐시는 항목별 파일 폴더

### Status: Accepted

### Context
앱이 쓰는 곳은 앱 데이터 폴더의 섹션 파일(원자적 쓰기)과 Git 복제본뿐이다. 브리핑 결과는 앱 데이터 폴더에 캐시한다(FR3.5). 캐시는 범위·언어마다 늘어난다. 옛 버전이 새 파일을 무시해야 되돌리기가 안전하다(team.md Deployment). U23 기준선은 섹션 파일 선례다.

### Decision
설정·동의는 섹션 `briefing`(실제 모드만), 기간별 횟수는 섹션 `briefing-usage`, 캐시는 `briefings/` 폴더에 항목마다 파일 하나로 둔다. 모든 쓰기는 app-settings의 원자적 쓰기를 거친다(Q3 A). 캐시 항목은 가명 상태로 저장한다(ADR-006). 보관 기간은 NFR Design이 정한다.

### Consequences
- (+) 작은 값은 기존 패턴 그대로이고, 캐시는 항목 하나를 쓸 때 다른 항목을 다시 쓰지 않는다.
- (+) 보관 기간이 지난 항목만 지우기 쉽다. 옛 버전은 모르는 섹션과 폴더를 무시한다.
- (−) app-settings에 "폴더 안 항목 파일" 쓰기를 더해야 한다(지금은 섹션 파일만).
- 보안: 캐시에는 실명이 없고(가명 상태), 권한은 기존 앱 데이터 폴더 규칙(폴더 700, 파일 600)을 따른다. 실제 사내 데이터에서 나온 캐시는 저장소 밖(앱 데이터 폴더)에만 있다(project.md Forbidden).

### Alternatives Rejected
- **모두 섹션 파일(Q3 B)**: 가장 단순하지만 캐시 섹션이 커지고 항목마다 섹션 전체를 다시 쓴다.
- **캐시를 메모리에만**: 재시작하면 같은 내용을 다시 불러 비용이 들고, FR3.5("앱 데이터 폴더에 캐시")와 어긋난다.

## ADR-005: 브리핑 캐시 키에 snapshotId를 넣지 않는다

### Status: Accepted

### Context
요청서는 캐시 키를 "snapshotId + 사실 묶음 해시"로 적었다. 그런데 5분 자동 다시 읽기는 내용이 같아도 새 snapshotId를 만든다(architecture "바뀐 것 없는 다시 읽기에도 새 snapshotId"). 요구사항의 통과 조건은 "같은 내용이면 자동 다시 읽기 뒤에도 다시 부르지 않음"이고, 키가 요청서와 달라지면 그 사실과 이유를 기록하기로 했다(FR3.5). 사실 묶음 해시는 같은 내용이면 같다(FR2.5).

### Decision
키는 범위 + 언어 + 사실 묶음 해시 + 모델 + 지시문 판(버전)이다. snapshotId는 넣지 않는다. 스냅샷과 다른 캐시는 바꾸지 않는다(Q4 A). **요청서와 다른 점**: snapshotId를 뺐다. 이유는 그것이 내용이 같아도 바뀌어 통과 조건을 깨기 때문이고, 내용은 사실 묶음 해시가 정확히 덮기 때문이다. 이 기록은 Functional Design에도 옮긴다.

### Consequences
- (+) 통과 조건을 그대로 만족한다. 스냅샷 의미와 기존 응답 모양·시험이 바뀌지 않는다(NFR5).
- (+) 모델이나 지시문이 바뀌면 키가 갈려 낡은 결과가 섞이지 않는다.
- (−) 캐시 적중을 확인하려면 먼저 사실 묶음을 만들어 해시를 내야 한다(그 비용은 NFR1 한도 안에서 재야 한다 — NFR Design).
- (중립) 다른 서버 캐시가 자동 다시 읽기마다 비는 문제는 그대로 남는다. 코드 지식 베이스의 개선 기회로 남긴다.

### Alternatives Rejected
- **스냅샷에 내용 지문을 더해 snapshotId 유지(Q4 B)**: 모든 캐시에 이득이지만 다시 읽기 관리자와 기존 캐시·시험 전체에 걸친 범위 확장이다.
- **요청서 원안(snapshotId + 해시)**: 자동 다시 읽기마다 키가 바뀌어 같은 내용을 다시 부른다. 통과 조건을 어긴다.

## ADR-006: 가명표는 서버 메모리에만, 실명 되돌리기는 서버가 응답 직전에

### Status: Accepted

### Context
사실 묶음의 사람 값은 늘 가명이고 실명 스위치는 없다(FR2.3, 요구사항 Q3 A). 가명표는 서버 안에만 두고 바깥으로 보내지 않는다. 화면은 서버가 되돌린 글자를 보인다. 캐시를 디스크에 둔다(ADR-004).

### Decision
FactPackBuilder가 사실 묶음과 함께 가명표를 만들고, 가명표는 서버 메모리에만 둔다. BriefingService는 Bedrock에 보낼 때 가명 상태 그대로, 캐시에도 가명 상태로 저장하고, 화면에 응답을 보내기 직전에 그때의 가명표로 실명을 되돌린다. 같은 입력이면 같은 가명 번호라(결정적), 캐시에서 꺼낸 브리핑도 그때 만든 가명표로 되돌릴 수 있다.

### Consequences
- (+) 바깥 전송 요청·캐시 파일·로그 어디에도 실명이 없다.
- (+) 브라우저에는 지금 다른 화면처럼 실명이 보인다(사람 화면과 같은 수준).
- (−) 가명 번호가 입력에서 결정적이어야 한다(정렬 규칙 고정 — FD). 출처가 바뀌어 사람 순서가 달라지면 사실 묶음 해시도 달라져 새 브리핑이 된다(정상 동작).
- 보안: 실명이 나가는 유일한 길(실명 스위치)이 없다. 가명표를 디스크에 쓰지 않는다.

### Alternatives Rejected
- **가명표를 브라우저에 보내 화면이 되돌림**: "가명표는 서버 안에만"과 어긋난다.
- **캐시에 실명으로 되돌린 글자를 저장**: 캐시 파일에 사람 이름이 남는다. 가명 상태 저장이 더 좁다.

## ADR-007: 화면 전달은 자리 등록, 설정 부분만 직접 배치

### Status: Accepted

### Context
화면 단위는 다른 화면 단위를 가져오지 않는다(ESLint). 대시보드·상세 화면은 자리 id만 두고 다른 단위가 `register.ts`로 채운다(architecture "화면 간 공유 대신 슬롯", C13·C26). 브리핑 카드는 팀 상세와 인텐트 요약 탭 맨 위, 조직 요약 줄과 팀 상황 줄은 대시보드에 둔다(mockups Q1 A·Q2 A). U23은 설정 화면(web-u2)에 기준선 부분을 직접 둔 선례가 있다.

### Decision
BriefingScreens가 web-u3(대시보드 리드 영역·대시보드 맨 아래·팀 상세)와 web-u4(요약 탭 맨 위)의 새 자리 넷에 app-shell 등록으로 부품을 끼운다. 자리 주인은 이 단위를 가져오지 않는다. 설정의 브리핑 부분만 web-u2 설정 화면에 직접 둔다. 부품 묶음은 지연 청크다.

### Consequences
- (+) 기존 경계 규칙을 그대로 지킨다. 조직 브리핑(Could)을 빼면 그 자리만 비어 그려지지 않는다(채우는 단위가 없으면 그리지 않는 자리 규칙).
- (+) 진입 묶음에는 자리 경계만 들어간다(NFR8).
- (−) `SLOT_OWNERS`에 자리 id를 손으로 더해야 한다(지금 29개).
- 보안: 해당 없음(화면 배치).

### Alternatives Rejected
- **자리 주인이 BriefingScreens를 직접 가져옴**: web-u3·u4의 "다른 화면 단위 가져오기 금지" 경계를 깬다.
- **새 "브리핑" 화면(경로·메뉴)**: mockups Q1에서 고르지 않았다. 새 경로가 진입 묶음에 들어간다.

## ADR-008: 오래됨과 마지막 정상 데이터는 reread-manager·snapshot이 맡는다

### Status: Accepted

### Context
한 출처가 실패하면 그 출처의 마지막 정상 워크스페이스를 유지하고 오래됨으로 표시한다(FR7.1). 오래됨은 화면·사실 묶음·특이점에 보인다(FR2.4, AC7.1.2). 실패한 출처도 부분 커서를 유지한다(FR7.2). 스냅샷 교체 지점은 reread-manager 한 곳이다.

### Decision
reread-manager가 실패 출처의 마지막 정상 데이터와 커서를 다음 읽기·스냅샷에 넘긴다. snapshot이 출처별 SourceFreshness(오래됨, 마지막 정상 읽기 시각)를 소유하고 싣는다. AnomalyDetector·BriefingService·화면은 이 값을 읽기만 한다. 크기·바이트 상한과 끝 N KB 검증은 record-reader가 맡는다.

### Consequences
- (+) 오래됨 판단이 한 곳이라, 특이점·사실 묶음·화면이 같은 값과 기준 시각을 쓴다(같은 사실은 같은 값).
- (+) 기록 해석은 여전히 record-reader에만 있다.
- (−) 스냅샷 모양에 출처별 필드가 늘어난다(기존 응답 모양은 더하기만 — NFR5, 모양은 Contract Design).
- 보안: 해당 없음. 읽기 전용은 그대로다.

### Alternatives Rejected
- **단위마다 오래됨을 따로 계산**: 같은 출처의 오래됨이 화면마다 달라질 수 있다.
- **record-reader가 마지막 정상 데이터를 보관**: 읽기 모듈이 스냅샷 생애 주기를 알게 되어 책임이 섞인다.

## ADR-009: 공통 헬퍼와 스타일 규격은 새 구성 요소 없이 기존 자리에 둔다

### Status: Accepted

### Context
CR-6·CR-7은 거의 같은 웹 데이터 훅 7종과 서버 재시도 루프 약 9벌을 하나로 모으라고 한다(FR8). 스타일 규격(FR5·FR6·FR9)은 토큰·공용 부품·화면 적용이다. 팀 관행은 지금의 코드 구성 관행을 그대로 쓰고, 기능 기준 폴더 재구성은 범위 밖이다(Q10 A). 새 CSS·폰트·아이콘·차트 라이브러리는 금지다.

### Decision
`withStableSnapshot()`은 snapshot에, `useResource`는 app-shell에 둔다. 토큰 파일과 공용 부품 규격(배지 무게, 히어로·칩 규칙, TableViewToggle, GlossaryPopover)은 visual-kit에 둔다. 용어집은 `src/shared` 아래 Glossary다. 각 화면 단위는 자기 화면만 고친다.

### Consequences
- (+) 새 경계 없이 "같은 부품을 고쳐 모든 화면이 함께 바뀌게"(스타일 가이드 5장)를 지킨다.
- (+) 옮긴 곳의 동작·응답 모양이 바뀌지 않는다는 것을 기존 시험으로 증명한다(FR8.3).
- (−) visual-kit과 app-shell이 커진다. 큰 파일 나누기는 범위 밖이다(코드 리뷰 3장, deferred-backlog로).
- 보안: 해당 없음.

### Alternatives Rejected
- **새 "design-system" 구성 요소**: 기존 visual-kit과 책임이 겹친다.
- **CSS-in-JS·토큰 라이브러리 도입**: 새 의존 금지(NFR7)와 진입 한도(NFR8)에 어긋난다.
- **헬퍼를 새 공유 모듈로**: 서버 헬퍼는 스냅샷을, 화면 훅은 셸 문맥(dataVersion)을 알아야 해서 각각의 주인 곁이 자연스럽다.
