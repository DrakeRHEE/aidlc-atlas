# 업무 규칙 — U36 u36-briefing-controls

> 입력:
> - `functional-design-questions.md`(Q1~Q4 모두 A), `entities.md`
> - `inception/units-generation/unit-of-work.md`(U36)
> - `inception/user-stories/stories.md`: US3.7 AC3.7.1~AC3.7.5, US4.1 AC4.1.1~AC4.1.4, US4.2 AC4.2.1~AC4.2.2, US4.4 AC4.4.1~AC4.4.5, US6.5 AC6.5.1~AC6.5.6
> - `inception/requirements-analysis/requirements.md`: FR3.9, FR4.1~FR4.5, FR6.6, FR6.7, NFR7, NFR10
> - `inception/contract-design/contract-summary.md`: C50~C53, C55, C56
> - `inception/refined-mockups/interaction-spec.md`: F1~F3, 1.5, BriefingCard·ConsentModal·PreviewModal
> - 지금 코드
>   - `src/server/u11-briefing/briefing/{service,routes,settings-store,settings-rules,settings-routes,port,wire-request,fake-port,verify}.ts`
>   - `src/server/main.ts`(`fakeBriefingPolicy`, `ATLAS_E2E_FAKE_BRIEFING`)
>   - `src/web/u11-briefing/{briefing/BriefingCard.tsx,BriefingSlot.tsx,settings/}`
>
> 이 단위가 끝나면 실제 모드 브리핑이 처음으로 켜질 수 있다. U35 BR352.3("U36 전에는 실제 모드가 늘 꺼짐")은 여기서 BR361.4로 바뀐다. 숫자 기본값(기간 횟수 상한, 기간 일수, 상한의 최댓값)은 NFR Design이 정한다.

```yaml
rules:
  # BR361 — 기본 꺼짐과 켜기 (US4.1, FR4.1)
  - id: BR361.1
    statement: 실제 모드 브리핑은 기본으로 꺼져 있다.
    category: policy
    applies_to: BriefingSettingsStore
    trigger: 설정을 읽을 때
    logic: "켜짐·횟수 상한·동의는 새 섹션 `briefing-controls`(판 1)에 둔다. U35의 `briefing.json`(프로필·리전·모델, 판 1)은 모양을 바꾸지 않는다(검토 Minor 1). 그래서 U35 코드로 되돌려도 `briefing.json`은 그대로 읽히고, 새 파일은 무시된다(팀 되돌리기 관행). `briefing-controls`가 없으면 `enabled: false`, `periodLimit`은 기본값, `consent: null`이다. 읽을 때 consent의 글자 필드(프로필·리전·모델)는 U35의 모양 검사와 키 모양 검사(isSecretLike)를 지나야 한다. 지나지 못하거나 모르는 필드가 있으면 깨진 섹션 규칙(이름을 바꾸어 옆에 두고 기본값)을 따른다. 그때 켜짐은 false가 된다. 켜짐이 true인데 지금 프로필 이름이 비어 있으면(손으로 고친 파일) 꺼짐으로 읽는다. 빈 프로필로는 켤 수 없으므로(BR361.2), AC4.3.4의 '빈 프로필에서 만들기' 갈래는 실제 모드에서 '꺼짐 + 켜는 방법 링크'로 먼저 닫힌다. '없는 프로필' 갈래는 U35대로 `credentials`와 설정 안내이고, 세지 않는다(BR366.3 (b))."
    violation: "저장소 시험: 빈 폴더 → enabled false. U35가 쓴 briefing.json만 있음 → 셋 필드 유지, enabled false, consent null. controls에 모르는 필드·키 모양 값 → 깨진 섹션, enabled false. 되돌리기 시험: U36이 쓴 briefing.json을 U35 파서가 그대로 읽음"
    source: AC4.1.1, FR4.1

  - id: BR361.2
    statement: 켜짐은 유효한 동의가 있을 때만 저장된다.
    category: validation
    applies_to: PUT /api/v1/briefings/settings
    trigger: 켜짐을 false에서 true로 바꾸는 PUT, 켜진 채 받는 곳(프로필·리전·모델)을 바꾸는 PUT
    logic: "PUT 본문은 닫혀 있다. 받는 필드는 profileName·region·modelId(U35)와 enabled·periodLimit·consentAccepted·consentFor다. 그 밖의 필드(`consent`, `recipient` 등)는 400 INVALID_INPUT(그 필드, reason invalid)이라, 동의를 직접 써 넣을 수 없다(검토 Minor 5). 위 두 경우에만 동의를 본다. PUT을 적용한 뒤의 값으로 동의 상태(BR362.2)를 잰다. `consentAccepted: true`가 함께 왔으면 먼저 BR362.1대로 기록한다. 그래도 valid가 아니면 409 CONFLICT `consent-required`이고 아무것도 저장하지 않는다. 같은 받는 곳으로 다시 켜면(동의가 이미 valid) `consentAccepted` 없이 저장된다. 동의가 needs-renewal인 동안에도 `periodLimit`만 바꾸는 PUT과 끄는 PUT은 저장된다(검토 Minor 5). 켜짐이 저장될 때 프로필 이름이 비어 있으면 400(field profileName, reason empty)이다. 빈 프로필로는 켤 수 없다(검토 Major 2)."
    violation: "라우트 시험: 동의 없이 enabled true → 409·파일 그대로. consentAccepted와 함께 → 200·동의 기록. 같은 받는 곳으로 껐다 켬 → consentAccepted 없이 200. needs-renewal에서 periodLimit만 → 200. 빈 프로필로 켬 → 400 empty. 본문에 consent → 400"
    source: AC4.1.2, AC4.1.3, Q1 A

  - id: BR361.3
    statement: 끄면 동의 기록은 남는다.
    category: policy
    applies_to: PUT /api/v1/briefings/settings
    trigger: enabled false PUT
    logic: "`enabled: false`는 언제나 저장된다. 동의 기록은 지우지 않는다. 그래서 같은 받는 곳으로 다시 켜면 다시 묻지 않는다(Q1 A)."
    violation: "라우트 시험: 켬 → 끔 → 켬(consentAccepted 없음) → 200"
    source: AC4.1.3, Q1 A

  - id: BR361.4
    statement: 실제 모드의 켜짐은 설정의 enabled로 정한다.
    category: policy
    applies_to: BriefingService(enabledFor)
    trigger: 실제 모드의 GET·POST·미리보기마다
    logic: "U35의 `fakeBriefingPolicy`(실제 모드는 늘 꺼짐, BR352.3)를 바꾼다. 정책은 요청마다 그 요청의 스냅샷 데이터 모드와, 요청 때 읽은 `briefing-controls`의 enabled와 동의로 정한다. 그래서 정책 인터페이스는 지금의 `enabledFor(dataMode)`에서 '데이터 모드와 지금 설정을 받아 off·sample·controls(실제 또는 흉내) 가운데 하나와 쓸 포트를 돌려주는' 모양으로 바뀐다(검토 Minor 3). 실제 모드에서 꺼져 있으면 GET은 `off`, POST는 200 `off`, 미리보기는 `blocked: disabled`다. 샘플 모드는 BR368, 시험 흉내는 BR368.8을 따른다."
    violation: "서비스 시험: 실제 모드·enabled false → off, 포트 호출 0. enabled true·동의 valid → ready. U35 startup 시험의 '실제 모드는 늘 꺼짐' 단언은 '기본 설정이면 꺼짐'으로 바뀐다(이유를 코드 요약에)"
    source: AC4.1.1, AC6.5.6, FR4.1

  - id: BR361.5
    statement: 설정 화면에 켜기 스위치·횟수 상한·기간·동의 상태가 있다.
    category: policy
    applies_to: BriefingScreens(설정의 브리핑 부분)
    trigger: 실제 모드 설정 화면
    logic: "U35 설정 부분 위쪽에 스위치 '브리핑 생성(바깥 모델로 보냄)'을 둔다. 아래에 '기간 생성 횟수 상한' 숫자 입력(정수 1 이상, 최댓값은 NFR Design)과 '기간: 최근 {periodDays}일'(읽기 전용) 글자를 둔다. 동의 상태 한 줄도 둔다: valid는 '동의함 · {시각}', needs-renewal은 '다시 동의 필요 — {바뀐 것}', none은 줄 없음. 스위치를 켤 때 동의가 valid가 아니면 저장하지 않고 동의 모달(BR363)을 연다. 프로필·리전·모델을 바꾸어 저장할 때 켜짐이면, 저장 전에 동의 모달을 연다(BR362.3). 샘플 모드에는 이 부분이 없다(U35 그대로)."
    violation: "화면 시험: 스위치 켬 → 모달, 취소 → 스위치 꺼짐·PUT 0회. 바뀐 받는 곳 저장(켜짐) → 모달. 상한 0·소수 → 입력란 아래 이유"
    source: AC4.1.2, FR4.1, FR4.5, interaction-spec F3

  # BR362 — 동의 기록과 상태 (US4.1, FR4.2, Q1 A)
  - id: BR362.1
    statement: 동의는 그 PUT을 적용한 뒤의 받는 곳으로 기록된다.
    category: policy
    applies_to: BriefingSettingsStore
    trigger: consentAccepted true PUT
    logic: "`consentAccepted: true`는 PUT 뒤 enabled가 true일 때만 받는다. 아니면 400 `INVALID_INPUT`(field consentAccepted, reason invalid)이다. 함께 `consentFor { profileName, region, modelId, packSchemaVersion }`가 와야 한다. 이것은 모달이 사람에게 보인 받는 곳이다(검토 Minor 2). 없으면 400(field consentFor, reason invalid)이다. PUT을 적용한 뒤의 profileName·region·modelId와 지금 FACT_PACK_SCHEMA_VERSION이 consentFor와 하나라도 다르면 409 CONFLICT `consent-stale`이다. 다른 탭에서 값이 바뀐 경우이고, 아무것도 저장하지 않는다. 화면은 새 값으로 모달을 다시 연다. 같으면 그 넷과 지금 FACT_KINDS, 서버 시계의 consentedAt을 기록한다. 앞 동의를 덮는다."
    violation: "저장소·라우트 시험: 다섯 값 기록, 시각은 주입한 시계 값. enabled false와 consentAccepted → 400. consentFor 없음 → 400. consentFor의 modelId가 서버 값과 다름 → 409 consent-stale, 파일 그대로"
    source: AC4.1.2, FR4.2

  - id: BR362.2
    statement: 동의 상태는 받는 곳 넷을 맞대어 정한다.
    category: calculation
    applies_to: BriefingSettingsStore
    trigger: 설정을 읽을 때마다
    logic: "기록이 없으면 none이다. profileName·region·modelId가 지금 설정과 글자 그대로 같고, packSchemaVersion이 지금 FACT_PACK_SCHEMA_VERSION과 같으면 valid다. 하나라도 다르면 needs-renewal이고, 다른 것을 `changed`에 넷의 순서로 담는다. 같은 받는 곳으로 껐다 켜는 것은 상태를 바꾸지 않는다."
    violation: "순수 시험: 넷이 같음 → valid. 넷 각각 하나만 다름 → needs-renewal, changed에 그 하나. 기록 없음 → none"
    source: AC4.1.3, Q1 A

  - id: BR362.3
    statement: 켜진 채 받는 곳을 바꾸려면 그 PUT에 동의가 함께 와야 한다.
    category: validation
    applies_to: PUT /api/v1/briefings/settings
    trigger: 켜진 채 받는 곳을 바꾸는 PUT
    logic: "BR361.2와 같은 판정이다. 켜진 채 프로필·리전·모델을 바꾸는데 그 PUT에 동의(consentAccepted + consentFor)가 없으면 409 `consent-required`이고 아무것도 저장하지 않는다. 그래서 켜짐이 저장된 동안 받는 곳은 동의한 그대로다. 꺼진 채 받는 곳을 바꾸면 그대로 저장되고, 다음에 켤 때 모달이 뜬다. 두 섹션(`briefing`, `briefing-controls`)을 함께 쓰는 PUT은 `briefing`을 먼저, `briefing-controls`를 나중에 쓴다. 뒤의 쓰기가 실패하면 500이다. 그때 켜짐과 동의는 앞 값 그대로라, 받는 곳만 바뀌어 동의가 needs-renewal이 된다. 그러면 보내기 전 검사(BR365.1)가 막으므로 동의 없이 나가는 일은 없다."
    violation: "라우트 시험: 켜짐에서 modelId만 바꿈(동의 없음) → 409·파일 그대로. 같은 PUT에 consentAccepted → 200·새 동의. 꺼짐에서 region 바꿈 → 200, 상태 needs-renewal"
    source: AC4.1.3, Q1 A

  - id: BR362.4
    statement: 앱 업데이트로 묶음 판이 오르면 보내기 전에 다시 동의를 받는다.
    category: policy
    applies_to: BriefingService
    trigger: 실제 모드의 미리보기·POST
    logic: "켜짐이 저장되어 있어도 동의 상태가 valid가 아니면 보내지 않는다. 미리보기는 `blocked: consent-required`, POST는 200 `blocked` + `consent-required`다. 세지 않는다. 카드는 '설정에서 다시 동의해 주세요'와 설정 링크를 보인다(BR369.8). 설정 화면은 '다시 동의 필요 — 사실 묶음 판'과 [다시 동의] 단추를 보이고, 누르면 동의 모달이 뜬다. 스위치는 켜진 채로 둔다."
    violation: "서비스 시험: 동의 판 2·지금 판 3·enabled true → POST blocked consent-required, 포트 0회, 장부 그대로"
    source: AC4.1.3, AC4.4.4, Q1 A

  # BR363 — 동의 모달과 받는 곳 표기 (US4.1, AC4.1.2, AC4.1.4, Q2 A)
  - id: BR363.1
    statement: 리전 표기는 모델 ID 앞머리로 정한다.
    category: calculation
    applies_to: BriefingSettingsStore(Recipient)
    trigger: 설정 GET마다
    logic: "모델 ID가 `global.`으로 시작하면 global이다. 모달은 '요청은 {region} 엔드포인트로 보내지만, AWS가 전 세계의 다른 리전에서 처리할 수 있습니다'라고 적는다. 추론 프로필 앞머리 없이 모델 공급자 이름(`anthropic.`)으로 시작하면 single이다. 모달은 '{region}에서 처리합니다'라고 적는다. 그 밖의 앞머리(`us.`·`eu.`·`apac.`·`jp.`·`au.`·`ca.`·`us-gov.` 같은 지역 앞머리와, 앱이 모르는 앞머리)는 geography다. 모달은 '{region}에서 받아 그 지역({앞머리}) 안의 여러 리전에서 처리할 수 있습니다'라고 적는다. 모르는 앞머리를 single로 보지 않는 것은, 한 리전이라고 잘못 적지 않으려는 것이다. crossRegion은 single이 아니면 true다. 한 리전으로만 간다고 적는 것은 single일 때뿐이다(AC4.1.4)."
    violation: "순수 시험: global.anthropic.claude-opus-5-5 → global·crossRegion true. us.anthropic.… → geography. xx.anthropic.…(모르는 앞머리) → geography. anthropic.… → single. 화면 시험: global 문구에 '다른 리전'"
    source: AC4.1.4

  - id: BR363.2
    statement: 앱은 받는 곳의 계정 번호를 확인하지 않는다.
    category: policy
    applies_to: BriefingSettingsStore, ConsentModal
    trigger: 동의 모달
    logic: "동의 전에는 AWS를 부르지 않고 자격 증명도 풀지 않는다. 계정 칸은 '프로필 {profileName}이 가리키는 AWS 계정 — 앱은 계정 번호를 확인하지 않습니다'라고 적는다. 프로필 이름이 비었으면 '프로필이 비어 있습니다 — 먼저 프로필 이름을 넣어 주세요'라고 적고 [동의하고 켜기]를 끈다. 서버도 빈 프로필로 켜는 PUT을 400으로 거절한다(BR361.2). 동의는 프로필 이름에 묶인다(BR362.2). C53 recipient.accountId는 싣지 않는다."
    violation: "서비스 시험: 모달을 여는 GET·동의 PUT 동안 포트·자격 증명 제공자 호출 0회. 화면 시험: 계정 문구, 빈 프로필이면 단추 꺼짐"
    source: AC4.1.2, Q2 A

  - id: BR363.3
    statement: 동의 모달은 보내는 것·받는 곳·남는 것·비용을 보인다.
    category: policy
    applies_to: ConsentModal
    trigger: 스위치 켬(동의 필요), 켜진 채 받는 곳 저장, [다시 동의]
    logic: "Cloudscape Modal(medium), 제목 '브리핑을 켜기 전에 확인해 주세요'. 표 네 줄이다. (1) 보내는 것: 사실 종류 목록(FACT_KINDS를 화면 이름으로)과 필드(이름·값·단위·출처·오래됨·용어). '기록 원문(질문·답변·문서 본문)과 실명은 보내지 않고, 사람은 사람 1·사람 2처럼 가명으로 보냅니다'. (2) 받는 곳: 계정(BR363.2), 리전(BR363.1), 모델(알려진 모델이면 이름과 ID, U35의 `src/shared/briefing-models.ts`). (3) 남는 것: '앱 데이터 폴더에 동의 기록·브리핑 결과·생성 횟수가 남습니다. 로그에는 토큰 수·추정 비용·결과 코드만 남습니다'. (4) 비용: '부를 때마다 비용이 듭니다. 기간마다 {periodLimit}회까지 부릅니다'. 단추는 [취소]와 [동의하고 켜기]다. Esc는 취소다. 열리면 초점이 제목으로 가고, 닫히면 스위치(또는 [다시 동의])로 돌아간다. 모든 글자는 React 글자 자식이다."
    violation: "화면 시험: 네 줄과 단추 둘, 취소·Esc → PUT 0회. e2e: 초점 가두기, Esc, 초점 복귀, axe 라이트·다크"
    source: AC4.1.2, interaction-spec ConsentModal

  # BR364 — 보내기 직전 미리보기 (US4.2, FR4.3, C51)
  - id: BR364.1
    statement: 미리보기는 보내기 전 검사를 POST와 같은 순서로 지난다.
    category: policy
    applies_to: GET /api/v1/briefings/preview
    trigger: 실제 모드 카드의 [만들기]·[다시 만들기]
    logic: "질의는 GET /briefings와 같다(spaceKey 또는 intentKey 하나, lang). 순서는 이렇다. 샘플 모드(흉내 아님) → 400 INVALID_INPUT(field mode). 모르는 범위 → 404. 꺼짐 → blocked disabled. 같은 (범위, 언어)의 도는 작업 → `running: true`(검토 Minor 6). 화면은 모달을 열지 않고 만드는 중으로 바뀌어 GET을 다시 조회한다. 그래서 다른 탭에서 이미 보낸 뒤라면 미리보기 모달이 뜨지 않는다(interaction-spec 1.5 마지막 단락). 둘 다 아직 보내지 않았으면 두 탭 모두 모달을 볼 수 있고, 뒤에 보낸 쪽은 합류한다(BR365.1 (3)). 그다음 묶음을 만든다(GET과 같은 빌드, 스냅샷 일관성 규칙 그대로). 동의 → blocked consent-required. 횟수 → blocked count-limit. 입력 토큰 → blocked token-limit. 모두 지나면 PreviewView다. 막혀도 packHash·usage·숫자는 싣는다(카드 안내에 씀). 캐시는 보지 않는다. 캐시 적중이면 GET이 이미 done이라 [만들기]가 없다. 경합으로 적중하면 POST가 보내지 않고 done을 돌려준다. 미리보기는 세지 않고, 캐시하지 않고, 포트를 부르지 않는다."
    violation: "라우트 시험: 여섯 갈래(샘플, 꺼짐, 도는 작업, 동의, 횟수, 토큰)와 통과의 응답. 모든 갈래에서 포트 0회, 장부 그대로"
    source: AC4.2.1, AC4.2.2, C51

  - id: BR364.2
    statement: 미리보기의 묶음은 보내는 묶음과 같다.
    category: constraint
    applies_to: BriefingService, BedrockGateway(요청 본문)
    trigger: 미리보기 뒤 같은 packHash로 POST
    logic: "PreviewView.pack은 요청의 데이터 영역(`dataTextOf({lang, pack})`)에 실리는 pack과 값이 같다. 사람은 보내는 그대로 가명('사람 N')이다. 가명표와 실명은 미리보기에 없다. 미리보기와 POST 사이에 묶음이 바뀌면 POST는 409 `pack-changed`이고(U33 그대로), 화면은 미리보기를 새로 연다."
    violation: "통합 시험: 미리보기 pack과, 같은 해시의 POST가 가짜 포트에 넘긴 데이터 영역의 pack이 JSON 글자 그대로 같다. 미리보기 응답에 데모 실명 0건"
    source: AC4.2.1

  - id: BR364.3
    statement: 미리보기 모달은 요약·전체 JSON·횟수와 [취소]·[보내기]를 보인다.
    category: policy
    applies_to: PreviewModal
    trigger: 미리보기 응답(막힘 아님)
    logic: "Cloudscape Modal(large), 제목 '보낼 내용 확인 — {범위 이름}'. 첫 문장: '사실 {n}개를 {모델 이름}(으)로 보냅니다. 사람 값은 가명 {k}명으로 보냅니다.' 그 아래 사실 종류별 개수 표, 어림 입력 토큰, '이번 기간 생성 {used}/{limit}회(최근 {periodDays}일)'이다. ExpandableSection '보낼 내용 전체(JSON)'는 접혀 있다. 펼치면 pack을 들여쓴 JSON 글자로 보인다(고정폭, 높이 제한·스크롤, React 글자 자식). 단추는 [취소]와 [보내기](주 단추)다. [보내기]는 그 packHash로 POST한다. [취소]·Esc는 아무것도 보내지 않고 초점을 [만들기]로 돌린다. 열리는 동안(묶음을 만드는 중)에는 Spinner이고 [보내기]가 꺼져 있다. 미리보기 요청이 실패하면 '보낼 내용을 만들지 못했습니다'와 [닫기]다. 막힘 응답이면 모달을 열지 않고 카드 안 경고를 보인다(BR369.8)."
    violation: "화면 시험: 첫 문장 숫자, 표, 횟수 줄, 취소 → POST 0회. e2e: 초점 가두기, Esc, [보내기] 뒤 초점이 카드 머리로, axe 라이트·다크"
    source: AC4.2.1, AC4.2.2, interaction-spec PreviewModal

  # BR365 — 생성 요청의 검사 순서 (C52, interaction-spec 1.5)
  - id: BR365.1
    statement: POST는 정한 순서로 검사하고, 보내기 전에 막히면 세지 않는다.
    category: policy
    applies_to: POST /api/v1/briefings
    trigger: POST마다
    logic: "지금 순서(Origin → 본문 → 모르는 범위 404)에 이어 이렇게 간다. (1) 샘플 모드(흉내 아님) → BR368.2. (2) 꺼짐 → 200 off. (3) 같은 (범위, 언어)의 도는 작업 → 합류 202(보내지 않음, 세지 않음). (4) 묶음 빌드. (5) packHash 다름 → 409 pack-changed. (6) regenerate인데 쓸 수 있는 브리핑이 있음 → 409 regenerate-not-needed. (7) 캐시 적중 → 200 done(세지 않음). (8) 동의 valid 아님 → 200 blocked consent-required. (9) 횟수 상한 → 200 blocked count-limit. (10) 입력 토큰 상한 → 200 blocked token-limit. (11) 같은 동기 구간에서 장부(기억)에 더하고 작업 칸을 등록한다(BR366.3). 이때부터 (3)의 합류가 이 칸을 본다. 응답은 202다. (12) 장부 쓰기를 기다린다. (13) 쓰기가 끝나면 두 섹션(받는 곳, 켜짐·동의)을 같은 시점에 한 번 읽어 값 한 벌을 만든다. 그 한 벌에서 꺼졌거나 동의가 valid가 아니면 장부(기억과 파일)를 되돌리고 포트를 부르지 않은 채 작업을 끝낸다. 실패 기억에 두지 않으므로 GET은 off나 ready로 돌아간다. (14) 그 값 한 벌의 프로필·리전·모델로 포트를 부른다. 설정을 다시 읽지 않는다(NFR 검토 R-02). (8)~(10)은 interaction-spec 1.5의 4~6과 같은 순서다. 미리보기(1.5의 7)는 화면의 일이라 서버 순서에 없다."
    violation: "라우트 시험: 갈래마다 응답과 포트 호출 수, 장부 길이. 막힘 셋·캐시 적중·합류에서 장부 그대로. 쓰는 동안 같은 키 두 번째 POST → 합류, 장부 +1, 포트 1회. 쓰는 동안 끔 → 포트 0회, 장부 되돌림"
    source: AC4.4.1, AC4.4.2, AC4.4.4, C52

  - id: BR365.2
    statement: 막힘은 보내지 않고, 캐시하지 않고, 실패 기억에도 두지 않는다.
    category: policy
    applies_to: BriefingService
    trigger: (8)~(10) 막힘
    logic: "응답은 BriefingState(state blocked, outcome.code, usage)다. token-limit이면 outcome에 estimatedInputTokens와 maxInputTokens를 더한다. 로그에 `briefing-blocked` 한 줄을 남긴다(scopeKind, lang, code). 범위 이름·묶음 글자는 남기지 않는다."
    violation: "서비스 시험: 막힘 뒤 GET은 ready, 캐시·실패 기억 0건, 로그 줄의 필드는 셋뿐"
    source: AC4.4.1, AC4.4.2, AC4.4.4, FR4.6

  - id: BR365.3
    statement: GET은 막힘을 돌려주지 않는다.
    category: policy
    applies_to: GET /api/v1/briefings
    trigger: GET마다
    logic: "막힘은 미리보기·POST의 답이다. GET은 지금처럼 off·ready·generating·done·failed만 돌려준다. 화면은 마지막 미리보기·POST의 막힘 답을 카드 안에 들고 있다가, 다음 GET이 done·generating이 되면 지운다. 실제 모드와 흉내에서 GET은 usage를 싣는다(화면의 횟수 표시)."
    violation: "서비스 시험: 횟수를 다 쓴 상태에서 GET → ready(usage.used = limit)"
    source: C50

  # BR366 — 기간 생성 횟수 (US4.4, FR4.5)
  - id: BR366.1
    statement: 횟수는 지금부터 거꾸로 기간 일수 안에 보낸 호출의 수다.
    category: calculation
    applies_to: BriefingService(UsageLedger)
    trigger: GET·미리보기·POST마다
    logic: "창은 (지금 − periodDays × 24시간, 지금]이다. 장부의 sentAt 가운데 창 안의 것을 센다. 미래 시각은 시계를 뒤로 돌린 뒤에 생긴다. 그런 시각이 지금 + 24시간 안이면 창 안으로 센다. 그래서 시계를 돌려도 덜 세지 않는다. 지금 + 24시간보다 먼 시각은 읽을 때 지금으로 당긴다(검토 Minor 4). 그러면 기간이 지나면 창에서 빠진다. 시계를 크게 앞으로 돌렸다 되돌려도 기간보다 오래 막히지 않는다. 당긴 수만 `briefing-usage-clock` warn 한 줄로 남긴다. 범위·언어와 상관없이 앱 전체에서 하나다."
    violation: "순수 시험: 경계(정확히 창의 시작은 밖, 지금은 안), 23시간 뒤 시각은 그대로 셈, 1년 뒤 시각은 지금으로 당겨 셈, 빈 장부 0"
    source: AC4.4.2, FR4.5

  - id: BR366.2
    statement: 횟수가 상한에 닿으면 막고, 다음에 될 시각을 알린다.
    category: validation
    applies_to: BriefingService
    trigger: 미리보기·POST의 횟수 검사
    logic: "used ≥ limit이면 count-limit이다. usage.nextAt은 창 안 가장 이른 sentAt + 기간이다. 카드는 '이번 기간 생성 {used}/{limit}회를 모두 썼습니다. 다음 생성은 {nextAt} 이후에 됩니다'라고 보인다. 상한을 used보다 낮게 바꾸면 그 즉시 막힌다."
    violation: "서비스 시험: limit 2, 보낸 호출 2 → blocked, nextAt 값. limit을 3으로 올림 → 통과"
    source: AC4.4.2

  - id: BR366.3
    statement: 보내기 직전에 장부에 미리 적고, Bedrock에 나간 호출만 1회로 남긴다.
    category: calculation
    applies_to: BriefingService
    trigger: BR365.1 (11)~(14)
    logic: "(11)의 동기 구간에서 횟수 판정, 기억 속 장부에 지금 시각 더하기, 작업 칸 등록을 한 번에 한다. 그래서 서로 다른 키의 두 요청이 상한 바로 앞에서 함께 와도 하나만 지나고, 같은 키의 두 번째 요청은 합류한다(검토 Major 1). 그 뒤 창 밖의 것을 지우고 섹션 쓰기로 저장한다. 미리 적은 항목은 포트의 결과로 이렇게 정한다(검토 Major 2, FR4.5 '실제로 보낸 호출'). (a) 요청이 Bedrock에 나간 결과면 남긴다. 성공, 거부, 형식 오류, 시간 초과, 서비스 오류가 여기에 든다. 서버가 인증을 거절한 경우(서명된 요청이 나간 뒤의 `UnrecognizedClientException`·`AccessDeniedException` 등)도 그 밖의 서비스 오류나 자격 증명 결과로 남긴다. (b) 자격 증명을 풀지 못해 서명 전에 끝난 `credentials`(U35의 `BriefingCredentialsError`, 프로필 없음·SSO 만료 등)는 나가지 않은 호출이다. 그 항목을 지우고 다시 쓴다. 이것으로 U35 BR351.2가 넘긴 '센다/막는다'를 닫는다. 결과 코드와 안내는 U35 그대로다(AC4.3.4). (c) BR365.1 (13)에서 끝난 작업도 지운다. 지우는 쓰기가 실패하면 그 한 번은 더 센 채로 두고 `briefing-usage-write-failed`를 남긴다. 덜 세는 쪽이 아니라 더 세는 쪽이다. 합류한 요청은 세지 않는다."
    violation: "서비스 시험: (a) 결과 다섯과 서버 인증 거절 각각 장부 +1. (b) 없는 프로필 → credentials, 장부 그대로. 같은 키 동시 둘 → +1. 다른 키 둘이 limit−1에서 동시 → 하나 202, 하나 blocked"
    source: AC4.4.3, AC4.4.4, AC4.3.4, FR4.5

  - id: BR366.4
    statement: 장부를 쓰지 못하면 보내지 않는다.
    category: policy
    applies_to: BriefingService
    trigger: BR365.1 (12) 저장 실패
    logic: "기억 속 장부를 되돌린다(세지 않음). 포트를 부르지 않고 작업을 failed + `service-error`로 끝낸다. 처음 요청은 이미 202를 받았으므로 GET 다시 조회로 이 결과를 본다. 그 칸에 합류한 요청도 같은 결과를 받는다. 실패 기억(15분)에 둔다. 로그에 `briefing-usage-write-failed` 한 줄(오류 이름·코드)을 남긴다. 비용을 셀 수 없으면 부르지 않는 쪽이다."
    violation: "서비스 시험: 쓰기 실패 주입 → 포트 0회, 장부 길이 그대로, GET failed service-error. 쓰는 동안 합류한 요청도 같은 결과"
    source: FR4.5, NFR10

  - id: BR366.5
    statement: 깨진 장부는 섹션 규칙대로 비우고 알린다.
    category: policy
    applies_to: BriefingService(UsageLedger)
    trigger: 장부를 처음 읽을 때
    logic: "읽지 못하는 파일(모양이 다름, JSON 아님)은 app-settings의 깨진 섹션 규칙(이름을 바꾸어 옆에 두기)을 따르고, 빈 장부로 시작한다. 로그에 `briefing-usage-reset` 한 줄(까닭 코드)을 남긴다. 사람의 앱 데이터 폴더 안의 자기 파일이라, 막아 두는 것보다 알리고 다시 세는 쪽이다."
    violation: "저장소 시험: 깨진 파일 → 옆으로 옮겨짐, used 0, 로그 한 줄"
    source: FR4.5

  - id: BR366.6
    statement: 기간 횟수 상한은 1 이상의 정수다.
    category: validation
    applies_to: PUT /api/v1/briefings/settings
    trigger: periodLimit이 온 PUT
    logic: "정수가 아니면 reason invalid, 1보다 작으면 not-positive, 최댓값(NFR Design)보다 크면 invalid다. 400 INVALID_INPUT의 details.fields에 담고 아무것도 저장하지 않는다(U35 부분 PUT 규칙)."
    violation: "라우트 시험: 0 → not-positive, 1.5 → invalid, 최댓값+1 → invalid"
    source: FR4.5, C53

  # BR367 — 토큰 상한 (US4.4, FR4.5)
  - id: BR367.1
    statement: 요청 전체의 어림 입력 토큰이 상한을 넘으면 보내지 않는다.
    category: validation
    applies_to: BriefingService
    trigger: 미리보기·POST의 토큰 검사
    logic: "어림은 보낼 요청 글자 전체(고정 지시문 + 데이터 영역 `dataTextOf({lang, pack})` + 출력 모양)를 U35의 `estimateTokens`로 잰 값이다. 이 값이 그 모델 설정의 maxInputTokens(지금 40,000, U35 NFR)를 넘으면 token-limit이다. 카드는 '보낼 사실이 너무 많아 보내지 않았습니다(어림 {n} 토큰, 상한 {limit})'와 특이점 목록을 보인다. 묶음을 잘라서 보내지 않는다."
    violation: "서비스 시험: 큰 묶음(상한 + 1) → blocked token-limit, 포트 0회, 장부 그대로. 상한 그대로 → 통과"
    source: AC4.4.1

  - id: BR367.2
    statement: 보내는 요청에는 늘 출력 토큰 상한이 실린다.
    category: constraint
    applies_to: BedrockGateway(요청 본문)
    trigger: 보낼 때마다
    logic: "U35 그대로 `max_tokens`에 maxOutputTokens(16,000)를 싣는다. U36은 바꾸지 않고, 시험으로 확인만 한다."
    violation: "통합 시험: 가짜 요청 처리기가 받은 본문의 max_tokens = 16,000"
    source: AC4.4.5

  # BR368 — 샘플 모드와 시험 흉내 (US3.7, FR3.9, Q3 A, Q4 A)
  - id: BR368.1
    statement: 고정 샘플은 시연 범위 셋의 ko·en 여섯 편이다.
    category: policy
    applies_to: SampleBriefingFile
    trigger: 파일을 쓸 때
    logic: "범위는 스페이스 github.com/demo-platform/orders/default, github.com/demo-platform/orders/payments와 인텐트 github.com/demo-platform/orders/default/261015-checkout-redesign이다(Q3 A, demo-guide.json의 고른 프로젝트·인텐트). 언어마다 한 편이다. 문장은 그 범위의 데모 사실 묶음(데모 기준 시각 anomalyAsOf에서 만든 것)의 사실 id를 근거로 쓰고, 숫자는 그 사실 값과 맞게 쓴다. 사람은 '사람 N'(ko)·'Person N'(en)으로 쓴다. 데모 데이터만 담는다."
    violation: "시험: 파일에 여섯 편, 범위 셋 × 언어 둘. 실제 사내 데이터 검사(데모 세계 검사와 같은 방식)"
    source: AC3.7.3, AC3.7.4, Q3 A

  - id: BR368.2
    statement: 샘플 모드의 만들기는 고정 샘플을 검증해 돌려주고, 바깥을 부르지 않는다.
    category: policy
    applies_to: BriefingService
    trigger: 샘플 모드(흉내 아님) POST
    logic: "그 (범위, 언어)의 샘플이 있으면, 지금 데모 묶음을 만들고 샘플 출력을 실제와 같은 검증기(U33·U34)로 검증한 뒤 실명으로 되돌려 BriefingView로 만든다. model 'sample', generatedAt은 데모 기준 시각, inputTokens·outputTokens·estimatedCostCents는 0이다. 응답은 200 done, sample true다. 동의·미리보기·횟수·장부·포트·캐시 파일은 없다. 그 범위·언어를 '보임'으로 기억한다(기억 칸 sample, 앱을 다시 켜면 잊음). packHash는 지금 데모 묶음의 해시이고, POST의 packHash가 다르면 409 pack-changed다(실제와 같음)."
    violation: "서비스 시험: 포트·자격 증명·네트워크 0회, 장부 파일 없음, 버린 수 0, 근거에 데모 사실과 상세 링크. e2e: 만들기 → 카드, 모달 없음"
    source: AC3.7.1, AC3.7.2, AC3.7.5, FR3.9

  - id: BR368.3
    statement: 샘플 모드의 GET은 샘플 유무와 보임 여부로 상태를 정한다.
    category: policy
    applies_to: GET /api/v1/briefings
    trigger: 샘플 모드(흉내 아님) GET
    logic: "샘플이 있고 아직 보이지 않았으면 ready(sample true)다. 보였으면 done이다(BR368.2와 같은 뷰). 샘플이 없는 범위는 off + sample true이다. 카드는 특이점 목록과 '이 범위에는 샘플 브리핑이 없습니다'를 보이고, 켜는 방법 링크는 없다. 샘플 모드에는 켜기 스위치가 없다(mockups Q7 A). usage는 싣지 않는다."
    violation: "서비스 시험: 세 상태. 화면 시험: off+sample 문구, 링크 없음"
    source: AC3.7.1, Q7 A, interaction-spec F2

  - id: BR368.4
    statement: 샘플 파일을 읽지 못하면 모든 범위가 샘플 없음이다.
    category: policy
    applies_to: BriefingService
    trigger: 샘플 파일을 처음 읽을 때
    logic: "파일이 없거나, JSON이 아니거나, 모양(판·필드·범위·언어)이 다르면 샘플이 하나도 없는 것으로 본다. 경고 로그 `briefing-samples-unreadable` 한 줄(오류 이름 또는 까닭 코드)을 남긴다. 앱은 그대로 돈다. 한 편만 모양이 다르면 그 편만 뺀다."
    violation: "서비스 시험: 없는 파일·깨진 JSON·편 하나 모양 다름"
    source: AC3.7.1, FR3.9

  - id: BR368.5
    statement: 샘플은 데모 데이터가 바뀌면 시험에서 드러난다.
    category: constraint
    applies_to: SampleBriefingFile
    trigger: npm test
    logic: "시험이 여섯 편마다 지금 데모 묶음의 해시가 파일의 packHash와 같은지, 검증에서 버린 문장이 0인지, 안건이 3~5개인지 본다. 데모 기록을 바꾸어 이 시험이 실패하면, 샘플 문장을 새 값에 맞게 고친다. 실행 중에는 저장된 packHash로 막지 않는다. 검증기가 맞지 않는 문장을 버리고 버린 수를 보인다(정직한 표시)."
    violation: "시험 자체"
    source: AC3.7.2

  - id: BR368.6
    statement: 샘플 브리핑의 다시 만들기는 꺼져 있다.
    category: policy
    applies_to: BriefingService, BriefingCard
    trigger: 샘플 done
    logic: "샘플 모드의 데모 데이터는 바뀌지 않으므로 regenerateAllowed와 dataChanged는 false다. [다시 만들기]는 꺼져 있고 툴팁은 '샘플 브리핑은 다시 만들 필요가 없습니다'다."
    violation: "화면 시험: 샘플 카드의 단추 aria-disabled와 툴팁"
    source: AC6.5.1, FR3.9

  - id: BR368.7
    statement: 샘플 카드 머리 오른쪽은 '샘플 브리핑 · 바깥 호출 없음'이다.
    category: policy
    applies_to: BriefingCard
    trigger: sample true done
    logic: "생성 시각·모델·비용 대신 이 한 줄을 small로 보인다. 나머지 카드 모양은 실제와 같다."
    violation: "화면 시험: 한 줄, 시각·비용 없음"
    source: AC3.7.1, interaction-spec F2

  - id: BR368.8
    statement: 시험 전용 플래그는 샘플 데이터 위에서 실제 모드의 통제 흐름을 가짜 클라이언트로 흉내 낸다.
    category: policy
    applies_to: server-entry(main.ts), BriefingService, BriefingSettingsStore, settings-routes
    trigger: 요청마다(플래그는 시작 때 읽고, 데이터 모드는 요청의 스냅샷으로 본다)
    logic: "`ATLAS_E2E_FAKE_BRIEFING=1`은 지금처럼 그 요청의 데이터 모드가 demo일 때만 듣는다(Q4 A). 들으면 브리핑 부분만 실제 모드처럼 돈다. 설정 라우트도 흉내 여부를 알아야 한다. 그래서 `settings-routes`의 GET 뷰와 PUT의 '샘플 모드면 409' 판정은 같은 정책 함수(BR361.4)를 쓴다. 흉내일 때 설정 GET·PUT은 실제 모드의 모양(sampleMode false)으로, 시험용 앱 데이터 폴더의 `briefing.json`·`briefing-controls`를 쓴다. 기본 꺼짐·동의·미리보기·장부·상한·실패가 실제와 같다. 포트는 가짜(model 'fake')다. 고정 샘플은 쓰지 않고 BriefingState.sample은 false다. 실제 클라이언트 모듈은 불러오지 않는다. 시작 로그 `briefing-fake-enabled`는 그대로다."
    violation: "서비스 시험: 플래그 + demo → 설정 sampleMode false, 기본 off, 동의 뒤 ready, 미리보기, 포트는 가짜. 실제 클라이언트 모듈 불러오기 0회"
    source: Q4 A, C52

  - id: BR368.9
    statement: 실제 모드에서는 시험 전용 플래그를 무시한다.
    category: policy
    applies_to: server-entry(main.ts), BriefingService, settings-routes
    trigger: 요청마다
    logic: "그 요청의 데이터 모드가 real이면 플래그가 있어도 가짜를 쓰지 않는다(C52). 실행 중에 데이터 모드가 바뀌어도 같다(데이터 모드는 요청마다 스냅샷에서 읽는다, 검토 Minor 3). 실제 모드는 설정의 enabled와 실제 포트를 쓴다(BR361.4). 지금 U33 `fake-flag.test.ts`의 '실제 모드에서 무시' 단언은 그대로다."
    violation: "시험: 실제 모드 + 플래그 → 가짜 포트 0회. 플래그 + demo로 시작한 뒤 real로 바꿈 → 다음 요청부터 가짜 0회, 설정 뷰는 실제 모드"
    source: C52, Q4 A

  # BR369 — 브리핑 카드 규격 (US6.5, FR6.6, FR6.7, SG-40~43)
  - id: BR369.1
    statement: 카드 머리는 제목·엷은 배지·생성 정보·다시 만들기다.
    category: policy
    applies_to: BriefingCard
    trigger: 카드를 그릴 때
    logic: "Container + Header variant h2 '브리핑'(조직 펼침은 h3, U44). 엷은 'AI 생성' 배지(U38의 엷은 무게, 중립)와 그 풀이 팝오버(검증의 한계, AC3.2.3, U33 그대로)는 제목 바로 옆에 둔다. 머리 오른쪽(Header actions)에는 가로 한 줄로 두 가지를 둔다(검토 Major 3). 앞은 생성 정보 한 줄(small)이다. 실제는 '{생성 시각} · {모델 이름} · 추정 {비용}'(비용을 모르면 '모름', U35)이고, 샘플은 BR368.7이다. 뒤는 [다시 만들기] 보조 단추(normal)다. 생성 정보는 Header description에 두지 않는다. description은 폭과 상관없이 늘 제목 아래라 AC6.5.1의 '머리 오른쪽'을 만족하지 못한다. 좁은 폭에서는 Cloudscape Header가 actions 묶음을 제목 아래 줄로 내린다. 그때 생성 정보와 [다시 만들기]는 함께 내려가고, 그 줄 안에서 [다시 만들기]가 오른쪽 끝이다. interaction-spec의 '1024px 미만: 생성 정보만 내려가고 단추는 오른쪽에 남음'과는 다르다. 변경 줄은 interaction-spec BriefingCard Responsive에 있다. 확인은 Build and Test 캡처(1024px 미만)에서 한다."
    violation: "화면 시험: h2, 제목 옆 배지 글자와 무게, actions 안의 생성 정보 줄과 단추 순서, description 없음(AC6.5.1). 캡처 표: 1280px에서 오른쪽, 좁은 폭에서 함께 내려감"
    source: AC6.5.1, SG-40

  - id: BR369.2
    statement: 다시 만들기는 데이터가 바뀌었거나 모두 버려졌을 때만 켜진다.
    category: policy
    applies_to: BriefingCard
    trigger: done·failed-all 카드
    logic: "켜지는 때는 둘이다. (1) dataChanged가 true(지금 묶음이 그 브리핑과 다름). 누르면 [만들기]와 같은 흐름이다(미리보기 → 보내기, 지금 packHash, regenerate false). (2) regenerateAllowed가 true(모두 버려짐, U33). 누르면 같은 흐름에 regenerate true다. 그 밖에는 꺼져 있고 aria-disabled와 툴팁 '데이터가 그대로라 다시 만들 필요가 없습니다'(disabledReason)를 둔다. 만드는 중에는 꺼져 있다. U33의 '데이터가 바뀌었습니다' 줄은 그대로 두고, 그 줄의 만들기 단추는 머리의 [다시 만들기]로 옮긴다."
    violation: "화면 시험: 세 경우의 켜짐·꺼짐과 툴팁. 옮긴 단추의 단언은 머리 단추 단언으로 옮긴다(팀 관행, 코드 요약에 적음)"
    source: AC6.5.1, mockups Q6 A

  - id: BR369.3
    statement: 카드 본문은 요약 → 판정 → 안건 → 특이점 → 다음 결정 → 버린 수 순서다.
    category: policy
    applies_to: BriefingCard
    trigger: done 카드
    logic: "한 줄 요약은 h3 크기 글자다(제목 요소가 아닌 문단, Cloudscape 글자 크기 속성). 요약이 버려졌으면 U33의 빈 자리 문구 그대로다. 다음은 상태 판정 배지(BR369.4)다. 주요 안건은 번호 목록이고 최대 5개다. 그다음이 특이점 설명, 다음 결정이다. 세 묶음의 이름은 카드 h2 아래의 h3이다. 문장마다 끝에 [근거] 펼침이 있다(U33·U43 그대로). 맨 아래에 '검증에서 버린 문장 {N}개'를 small 보조 글자로 늘 보인다(0개도). 지금 코드는 판정이 요약보다 앞이라 순서를 바꾼다."
    violation: "화면 시험: 순서(AC6.5.2). 기존 시험의 순서 기대값을 바꾸고 단언 수는 그대로(이유를 코드 요약에)"
    source: AC6.5.2, AC6.5.3, SG-41, SG-42

  - id: BR369.4
    statement: 상태 판정 배지는 중립 색이다.
    category: policy
    applies_to: BriefingCard
    trigger: done 카드
    logic: "판정 넷(on-track, watch, at-risk, unclear)과 모르는 값 모두 엷은 중립 배지에 글자로만 보인다. 뜻은 글자가 전한다. 지금 코드의 판정별 의미 색을 없앤다. AI가 쓴 판정이 화면의 다른 사실(규칙 특이점의 심각도 색)보다 크게 말하지 않게 하려는 것이다(SG-42, US6.5)."
    violation: "화면 시험: 넷과 모르는 값의 배지 의미가 neutral. 대비 시험 4.5:1(라이트·다크)"
    source: AC6.5.2, AC6.5.4, SG-42

  - id: BR369.5
    statement: 카드에는 말풍선·아바타·타자 효과가 없고, 글자는 React 글자 자식으로만 그린다.
    category: constraint
    applies_to: BriefingCard
    trigger: 늘
    logic: "만드는 중은 StatusIndicator loading 한 줄이다. 글자가 한 자씩 나타나는 효과가 없다. 모델 응답과 기록에서 온 글자는 React 글자 자식으로만 그린다. `<b>`, `**굵게**`, `[링크](…)`는 그 글자 그대로 보인다."
    violation: "화면 시험: 마크업 표본 셋이 글자 그대로(AC6.5.5). 린트 react/no-danger 그대로. 캡처 표(AC6.5.4)"
    source: AC6.5.4, AC6.5.5, FR6.7, SG-42

  - id: BR369.6
    statement: 꺼진 카드 자리는 특이점 목록과 켜는 방법 링크 한 줄이다.
    category: policy
    applies_to: BriefingSlot
    trigger: state off(실제)
    logic: "U32·U33 그대로 특이점 목록 끝에 '설정에서 브리핑을 켜기 >' 링크(/settings#briefing) 한 줄이다. off + sample true는 BR368.3의 문구이고 링크가 없다."
    violation: "화면 시험(AC6.5.6): 목록과 링크 한 줄. sample이면 링크 없음"
    source: AC6.5.6, SG-43

  - id: BR369.7
    statement: 실제 모드의 만들기는 미리보기를 거쳐 보낸다.
    category: policy
    applies_to: BriefingCard
    trigger: ready 카드의 [만들기], 켜진 [다시 만들기]
    logic: "실제 모드와 흉내에서 [만들기]는 먼저 미리보기를 요청한다(BR364.1). 막힘이면 카드 안 경고(BR369.8)이고 모달을 열지 않는다. 아니면 미리보기 모달(BR364.3)을 연다. [보내기]는 POST(packHash)다. 202면 카드가 만드는 중이 되고, 초점은 카드 머리로 간다. 200 done(경합 캐시 적중)이면 결과를 그린다. 409 pack-changed면 미리보기를 새로 연다(한 번). 샘플 모드의 [만들기]는 미리보기 없이 바로 POST한다(BR368.2)."
    violation: "화면 시험: 막힘 → 경고·모달 없음. 미리보기 → 보내기 → POST 1회. pack-changed → 미리보기 다시. 샘플 → 미리보기 요청 0회"
    source: AC4.2.1, AC4.2.2, AC3.7.5, interaction-spec F1

  - id: BR369.8
    statement: 막힘은 카드 안 경고와 할 일 하나로 보인다.
    category: policy
    applies_to: BriefingCard
    trigger: 미리보기·POST의 막힘 답
    logic: "Cloudscape Alert type warning이다. consent-required는 '설정에서 다시 동의해 주세요' + 설정 링크(/settings#briefing)다. count-limit은 BR366.2 문구다. token-limit은 BR367.1 문구다. disabled(경합으로 꺼짐)는 '브리핑이 꺼졌습니다'이고, 상태를 다시 읽는다. 특이점 목록은 그대로 보인다. 경고는 aria-live polite로 한 번 알린다. 다음 GET이 done·generating이면 경고를 지운다(BR365.3)."
    violation: "화면 시험: 코드 넷의 문구와 링크, 특이점 목록 유지. e2e: 횟수 상한에 닿은 뒤 경고, axe"
    source: AC4.4.1, AC4.4.2, interaction-spec F1
```

## 요약 표

| ID | 규칙 | 근거 |
|---|---|---|
| BR361.1~361.5 | 새 섹션 `briefing-controls`(되돌리기 안전), 기본 꺼짐, 닫힌 PUT·빈 프로필 거절, 켜짐은 동의가 있을 때만, 끄면 동의 남음, 요청마다 정책 = 데이터 모드 + 설정, 설정 화면 | AC4.1.1~4.1.3, AC6.5.6 |
| BR362.1~362.4 | 동의는 모달이 보인 받는 곳(consentFor)과 같을 때만 기록(다르면 consent-stale), 상태는 받는 곳 넷으로(Q1 A), 켜진 채 바꾸면 동의 함께, 판이 오르면 다시 동의 | AC4.1.2, AC4.1.3 |
| BR363.1~363.3 | 리전 표기 셋(global·geography·single), 계정 번호 확인 안 함(Q2 A), 모달 네 줄 | AC4.1.2, AC4.1.4 |
| BR364.1~364.3 | 미리보기 검사 순서(도는 작업이면 running), 보내는 묶음과 같음, 모달 | AC4.2.1, AC4.2.2 |
| BR365.1~365.3 | POST 검사 순서 14단계(동기 구간에서 장부·작업 칸 → 쓰기 → 다시 확인 → 포트), 막힘은 세지·캐시하지 않음, GET은 막힘 없음 | AC4.4.1, AC4.4.2, AC4.4.4 |
| BR366.1~366.6 | 움직이는 창(먼 미래 시각은 지금으로), 상한과 다음 시각, 미리 적고 나간 호출만 남김(서명 전 credentials는 지움), 쓰기 실패면 보내지 않음, 깨진 장부, 상한 값 검사 | AC4.4.2~4.4.4, AC4.3.4 |
| BR367.1~367.2 | 요청 전체 어림 > 40,000이면 막음, 출력 상한은 늘 실림 | AC4.4.1, AC4.4.5 |
| BR368.1~368.9 | 시연 범위 여섯 편(Q3 A), 검증해서 돌려줌, GET 세 상태, 파일 문제, 데모 변화 시험, 다시 만들기 꺼짐, 머리 한 줄, 시험 흉내(Q4 A), 실제 모드는 플래그 무시 | AC3.7.1~3.7.5 |
| BR369.1~369.8 | 카드 머리(배지는 제목 옆, 생성 정보와 다시 만들기는 오른쪽 actions), 다시 만들기 켜짐 조건, 본문 순서, 판정 중립, 효과 없음·글자만, 꺼진 자리, 미리보기 거쳐 보내기, 막힘 경고 | AC6.5.1~6.5.6 |
