# 기능 명세 — U36 u36-briefing-controls

> 입력:
> - `functional-design-questions.md`(Q1~Q4 모두 A), `entities.md`, `rules.md`(BR361~BR369)
> - `inception/user-stories/stories.md`: US3.7, US4.1, US4.2, US4.4, US6.5(이 단위가 구현하는 스토리)
> - `inception/units-generation/unit-of-work.md` U36, `unit-of-work-story-map.md`
> - `inception/requirements-analysis/requirements.md`: FR3.9, FR4.1~FR4.5, FR6.6, FR6.7, NFR7, NFR10
> - `inception/contract-design/contract-summary.md`: C50~C53, C55, C56
> - `inception/refined-mockups/interaction-spec.md`: F1~F3, 1.5, BriefingCard·ConsentModal·PreviewModal, `refined-mockups-questions.md` Q5~Q7 A
> - 지금 코드(2026-11-17 조사, 근거 줄은 `rules.md` 머리)

## 1. 이 단위가 하는 일

실제 모드 브리핑을 처음으로 켤 수 있게 하고, 켤 때와 보낼 때마다 사람이 확인하게 한다. 또 비용에 상한을 두고, 샘플 모드에 고정 샘플을 두고, 브리핑 카드 규격을 마친다.

- **스토리**(`stories.md`): US3.7 샘플 모드의 고정 브리핑, US4.1 기본 꺼짐과 첫 동의, US4.2 보내기 직전 미리보기, US4.4 토큰과 횟수 상한, US6.5 브리핑 카드.
- **서버**
  - BriefingSettingsStore: 새 섹션 `briefing-controls`(켜짐·상한·동의), 받는 곳. `briefing.json`은 그대로다.
  - `settings-routes`: 닫힌 PUT 필드, consentFor·consent-stale, 흉내를 아는 GET 뷰와 샘플 모드 409 판정.
  - BriefingService: 검사 순서, 미리보기, 횟수 장부, 토큰 상한, 샘플, 시험 흉내.
  - 정책 인터페이스: `enabledFor(dataMode)` → '데이터 모드와 지금 설정 → off·sample·controls와 포트'(BR361.4).
  - server-entry(`main.ts`): `fakeBriefingPolicy`를 이 정책으로 바꾼다.
- **화면**
  - 설정의 브리핑 부분: 스위치, 상한, 동의 상태, ConsentModal.
  - 카드: PreviewModal, 머리, 본문 순서, 막힘 경고.
- **데이터**: `demo/briefing-samples.json`(새, 데모 데이터만).
- **바꾸지 않는 것**
  - 사실 묶음 모양과 판(3).
  - 검증 규칙, 캐시 키·코덱(판 2).
  - 실제 클라이언트(U35), 로그의 기존 줄.
  - CSP `connect-src`.

## 2. 흐름 (워크플로)

### W1 실제 모드에서 처음 켜기 (US4.1, BR361·BR362·BR363)

1. 설정 > 브리핑(바깥 모델)을 연다. GET 설정의 결과는 `enabled false`, `consent.state none`이다(BR361.1).
2. 스위치를 켠다. 동의가 valid가 아니므로, 화면은 저장하지 않고 동의 모달을 연다. 열려 있는 입력값(프로필·리전·모델)을 받는 곳으로 보인다(BR363.3).
3. 모달에는 네 줄이 있다.
   - 보내는 것
   - 받는 곳: 계정은 확인하지 않음(BR363.2), 리전 표기(BR363.1), 모델
   - 남는 것
   - 비용
4. [취소]나 Esc를 누르면 모달이 닫힌다. 스위치는 꺼진 채이고 PUT은 0회다. 초점은 스위치로 간다.
5. [동의하고 켜기]를 누르면 PUT `{enabled: true, consentAccepted: true, consentFor: {모달이 보인 넷}, + 바뀐 입력값}`을 보낸다. 서버는 PUT을 적용한 뒤의 값이 consentFor와 같은지 본다. 같으면 동의를 기록하고(BR362.1) 켜짐을 저장한다(BR361.2). 응답은 GET과 같은 모양이고 `consent.state valid`다. 다르면 409 `consent-stale`이고, 화면은 새 값으로 모달을 다시 연다.
6. 모달이 닫히고 초점은 스위치로 간다. 카드에 [만들기]가 보인다.

다른 갈래:

| 상황 | 동작 |
|---|---|
| 같은 받는 곳으로 껐다 켬 | 모달 없이 PUT `{enabled: true}` → 200(BR361.3) |
| 켜진 채 프로필·리전·모델을 바꾸어 [저장] | 화면은 저장 전에 모달을 연다. 동의 PUT 하나로 저장한다(BR362.3) |
| 꺼진 채 받는 곳을 바꾸어 [저장] | 그대로 저장한다. 상태는 needs-renewal이다(BR362.3) |
| 앱 업데이트로 묶음 판이 오름 | 설정에 '다시 동의 필요 — 사실 묶음 판'과 [다시 동의]가 보인다. 카드의 만들기는 막힘이다(BR362.4) |
| 프로필 이름이 빔 | 모달의 계정 칸에 안내가 보이고 [동의하고 켜기]가 꺼져 있다. 서버도 400 empty로 거절한다(BR361.2·BR363.2) |
| 상한만 바꿈(동의 needs-renewal 중) | 그대로 저장된다(BR361.2) |

### W2 실제 모드에서 만들기 (US4.2, US4.4, BR364·BR365·BR366·BR367·BR369.7)

1. 카드는 `ready`이다. GET이 usage를 싣는다(BR365.3). [만들기]를 누른다.
2. 화면이 GET `/briefings/preview`를 부른다(BR364.1). 서버는 꺼짐 → 묶음 빌드 → 동의 → 횟수 → 입력 토큰 순서로 본다.
3. **막힘이면** 모달을 열지 않는다. 카드 안에 경고가 보이고(BR369.8) 특이점 목록은 그대로다. 아무것도 보내지 않고 세지 않는다.
4. **통과하면** 미리보기 모달이 열린다(BR364.3).
   - 첫 문장, 사실 종류별 개수, 어림 입력 토큰, 이번 기간 횟수가 보인다.
   - 전체 JSON은 접혀 있다.
5. [취소]나 Esc를 누르면 아무것도 보내지 않는다. 초점은 [만들기]로 간다(AC4.2.2).
6. [보내기]를 누르면 POST `{scope, lang, packHash}`를 보낸다. 서버는 BR365.1의 14단계를 지난다.
   - 같은 동기 구간에서 장부(기억)에 미리 적고 작업 칸을 등록한 뒤 202를 돌려준다.
   - 장부 쓰기가 끝나면 켜짐과 동의를 다시 보고 포트를 부른다(BR366.3).
   - 화면은 만드는 중이 되고, 초점은 카드 머리로 간다.
7. 화면은 1초마다 GET으로 다시 조회한다(U33). 결과가 오면 카드를 그리고, 결과와 버린 수를 aria-live로 한 번 알린다.

다른 갈래:

| 상황 | 동작 |
|---|---|
| 409 pack-changed(미리보기와 POST 사이에 다시 읽기) | 미리보기를 새로 연다. 한 번만 하고, 또 바뀌면 안내한다 |
| 경합으로 캐시 적중 | POST가 보내지 않고 200 done이다. 세지 않는다 |
| 두 탭 | 한 탭이 이미 보냈으면, 다른 탭의 미리보기는 `running`이라 모달이 뜨지 않고 만드는 중이 된다(BR364.1). 둘 다 아직 보내지 않았으면 두 탭 모두 모달을 볼 수 있다. 먼저 보낸 쪽이 작업을 시작하고 뒤의 POST는 합류 202다. 세는 것은 1회다(BR366.3) |
| 장부 쓰기 실패 | 보내지 않는다. failed service-error이고 세지 않는다. 합류한 요청도 같다(BR366.4) |
| 쓰는 동안 다른 탭에서 끔·받는 곳 바꿈 | 다시 확인에서 멈춘다. 보내지 않고, 장부를 되돌리고, 카드는 off나 ready로 돌아간다(BR365.1 (13)) |
| 없는 프로필(자격 증명을 풀지 못함) | credentials와 설정 안내다(U35). 나가지 않은 호출이라 세지 않는다(BR366.3 (b)) |
| 보낸 뒤 실패(거부·시간 초과·형식·서비스·서버 인증 거절) | 카드 안 error Alert이고 1회로 센다(BR366.3 (a)) |

### W3 다시 만들기 (BR369.2)

1. 결과 카드(done)에서 dataChanged가 true면 '데이터가 바뀌었습니다' 줄이 보이고 머리의 [다시 만들기]가 켜진다. 누르면 W2의 2단계부터 간다. 지금 packHash로 보내고 regenerate는 false다.
2. 모두 버려진 카드(failed-all)에서는 regenerateAllowed가 true다. [다시 만들기]를 누르면 W2의 2단계부터 regenerate true로 간다.
3. 그 밖에는 [다시 만들기]가 꺼져 있고 툴팁이 보인다.

### W4 샘플 모드 (US3.7, BR368.1~368.7)

1. 플래그가 없는 샘플 모드에서 카드를 연다. GET 결과는 셋 가운데 하나다(BR368.3).
   - 샘플이 있는 범위는 `ready, sample true`다.
   - 이미 보인 범위는 `done`이다.
   - 샘플이 없는 범위는 `off, sample true`다.
2. `ready`에서 [만들기]를 누르면 미리보기 없이 바로 POST한다(BR369.7). 서버는 데모 묶음을 만들고, 샘플 출력을 검증해 실명으로 되돌린 뒤 200 done을 돌려준다(BR368.2). 바깥 호출·동의·횟수가 없다.
3. 카드 머리 오른쪽에는 '샘플 브리핑 · 바깥 호출 없음'이 보인다. [다시 만들기]는 꺼져 있다(BR368.6·368.7).
4. 샘플이 없는 범위에서는 특이점 목록과 '이 범위에는 샘플 브리핑이 없습니다'가 보인다. 켜는 방법 링크는 없다.

### W5 시험 흉내 (e2e 두 번째 서버, BR368.8·368.9)

- 두 번째 서버는 `ATLAS_E2E_FAKE_BRIEFING=1`과 샘플 데이터 모드로 뜬다. 이 서버에서는 W1~W3이 그대로 돈다. 다른 점은 둘이다.
  - 포트는 가짜(model 'fake')다.
  - 설정은 시험용 앱 데이터 폴더에 있다.
- e2e는 이 서버로 다음을 본다.
  - 켜기·동의 모달: 초점, Esc, axe 라이트·다크
  - 미리보기 모달: 같은 항목
  - 만들기 → 결과, 횟수 상한 경고
- e2e는 첫 서버(플래그 없음)로 W4를 본다.
- 실제 모드에서는 플래그를 무시한다.

## 3. 상태 기계

### 3.1 동의 상태 (ConsentState, BR362.2)

```mermaid
stateDiagram-v2
    [*] --> none
    none --> valid: PUT consentAccepted + enabled true
    valid --> needs_renewal: 받는 곳 바뀜(꺼진 채 저장) 또는 묶음 판이 오름
    needs_renewal --> valid: PUT consentAccepted + enabled true
    valid --> valid: 끄기 / 같은 받는 곳으로 켜기
```

글자 대체:
- none → valid: 동의 PUT.
- valid → needs-renewal: 꺼진 채 프로필·리전·모델을 바꾸어 저장하거나, 앱 업데이트로 묶음 판이 오를 때.
- needs-renewal → valid: 동의 PUT.
- 켜진 채 받는 곳을 바꾸는 저장은 동의 PUT으로만 된다. 그래서 그 저장은 valid → valid다.

### 3.2 실제 모드 카드 (BriefingCard, interaction-spec States에 더함)

```mermaid
stateDiagram-v2
    [*] --> off: enabled false
    off --> ready: 켬 + 동의 valid
    ready --> previewing: 만들기
    previewing --> ready: 취소 / Esc
    previewing --> warned: 막힘 답(동의·횟수·토큰)
    warned --> previewing: 만들기 다시
    previewing --> generating: 보내기(202)
    generating --> done: 성공
    generating --> failed: 실패 다섯
    failed --> previewing: 만들기
    done --> previewing: 다시 만들기(dataChanged 또는 모두 버림)
```

글자 대체:
- off는 꺼짐이다. ready는 [만들기]가 보이는 상태다.
- previewing은 미리보기를 요청했거나 모달이 열린 상태다. 막힘 답이면 warned로 가고, 카드 안에 경고가 보인다.
- 보내기를 누르면 generating이 되고, 결과에 따라 done이나 failed가 된다.
- done에서는 [다시 만들기]가 켜졌을 때만 다시 previewing으로 간다.
- warned와 previewing은 서버 상태가 아니고 화면의 상태다(BR365.3).

### 3.3 샘플 모드 카드

- off(sample): 샘플이 없는 범위다.
- ready(sample): 샘플이 있는 범위다.
- done(sample): POST 뒤이고, 앱을 다시 켜기 전까지 유지된다.
- 샘플 모드 카드에는 previewing·warned·failed가 없다.

## 4. API 변경 (더하기만)

| 계약 | 변경 |
|---|---|
| C50 GET `/briefings` | `sample`이 샘플 모드에서 true다. `usage { used, limit, periodDays, nextAt? }`는 실제 모드와 흉내에서 싣는다. `off + sample true` = 그 범위에 샘플 없음. GET은 `blocked`를 돌려주지 않는다. `outcome`에 token-limit의 `estimatedInputTokens`·`maxInputTokens`를 더한다 |
| C51 GET `/briefings/preview` | 새 라우트다. 질의는 GET `/briefings`와 같고, 닫힌 질의와 `no-store`도 같다. 샘플 모드는 400(field mode)이다. 도는 작업이 있으면 `running: true`(더함)다. `estimatedInputTokens`는 요청 전체로 잰다(BR367.1). `pack`은 보내는 pack과 같다(BR364.2) |
| C52 POST `/briefings` | 검사 14단계(BR365.1). 200 `blocked`가 처음으로 나온다. 샘플 모드는 200 done(sample)이다 |
| C53 GET·PUT `/briefings/settings` | 실제 모드 GET에 `enabled`·`periodLimit`·`periodDays`·`consent { state, changed?, consentedAt?, profileName?, region?, modelId? }`·`recipient { profileName, region, modelId, routing, crossRegion }`를 싣는다. `accountId`는 싣지 않는다(Q2 A). PUT 본문은 닫혀 있다. profileName·region·modelId·enabled·periodLimit·consentAccepted·consentFor만 받는다. 409 `consent-required`·`consent-stale`, 400 `consentAccepted`·`consentFor` invalid, `profileName` empty. 저장은 섹션 둘(`briefing`, `briefing-controls`)이다 |

## 5. 로그 (숫자와 코드만, FR4.6)

| 줄 | 수준 | 필드 |
|---|---|---|
| `briefing-blocked` | info | scopeKind, lang, code |
| `briefing-preview` | debug | scopeKind, lang, facts, estimatedInputTokens |
| `briefing-consent-recorded` | info | packSchemaVersion, routing |
| `briefing-usage-write-failed` | error | errorName, code |
| `briefing-usage-reset` | warn | reason |
| `briefing-usage-clock` | warn | pulled(당긴 수) |
| `briefing-send-aborted` | info | scopeKind, lang, reason(보내기 전에 끝남 — NFR 설계 PD-1a에서 더함) |
| `briefing-samples-unreadable` | warn | errorName 또는 reason |

범위 이름·프로필 이름·묶음 글자·응답 글자는 어느 줄에도 없다. 기존 줄(`briefing-job-*`)은 그대로다.

## 6. 해석과 그 이유

1. **"고정 샘플 사실 묶음"을 따로 두지 않는다.**
   - FR3.9는 고정 샘플 사실 묶음과 고정 샘플 브리핑을 말한다. 샘플 모드의 데모 기록은 저장소에 고정되어 있고, 데모 기준 시각(`anomalyAsOf`)도 고정이다. 그래서 그 범위의 데모 묶음은 늘 같다. 그것을 그대로 고정 샘플 묶음으로 쓴다.
   - 묶음을 파일에 따로 두면 같은 사실이 두 곳에 생기고, 데모 데이터가 바뀔 때 서로 어긋난다. 대신 시험이 해시와 버린 수 0을 본다(BR368.5).
   - 근거 펼침은 지금 데모 묶음의 사실과 상세 링크를 보인다(AC3.7.2).
2. **횟수는 보내기 직전에 미리 적고, 나간 호출만 남긴다(검토 Major 1·2).**
   - 상한 판정과 적기가 한 동기 구간이어야, 서로 다른 키의 동시 요청이 상한을 넘지 않는다. 작업 칸도 같은 구간에서 등록해야 같은 키의 요청이 합류한다. 그래서 '미리 적기'다.
   - FR4.5·AC4.4.3은 "Bedrock에 실제로 보낸 호출"만 센다. 자격 증명을 풀지 못해 서명 전에 끝난 `credentials`는 나가지 않은 호출이라 지운다. U35 BR351.2가 U36에 넘긴 결정을 이것으로 닫는다.
   - 서버가 서명된 요청을 받아 인증을 거절한 경우는 나간 호출이라 센다.
   - 지우는 쓰기가 실패하면 더 센 쪽으로 둔다. 비용 통제(NFR10)에서는 덜 세는 것보다 더 세는 것이 안전하다.
   - 빈 프로필은 서버가 켜짐을 저장할 때 막는다(BR361.2). 그래서 AC4.3.4의 '빈 프로필' 갈래는 실제 모드에서 꺼짐으로 먼저 닫히고, '없는 프로필' 갈래만 credentials로 간다.
3. **GET은 막힘을 계산하지 않는다(BR365.3).**
   - 막힘은 사람이 [만들기]를 누른 답이다. GET이 막힘을 미리 계산하면 5분 다시 읽기마다 카드가 바뀌어 보이고, 상태가 하나 더 는다.
   - usage는 싣는다. 그래서 횟수는 늘 보인다.
4. **판정 배지를 중립으로 바꾼다(BR369.4).** U33은 판정마다 의미 색을 썼다. SG-42 "색은 중립"과 US6.5 "AI가 쓴 글이 다른 사실보다 크게 말하지 않게"를 따른다.
5. **'데이터가 바뀌었습니다' 줄의 단추를 머리로 옮긴다(BR369.2).** 같은 동작의 단추가 두 곳에 있으면 SG-35(주 단추 하나)와 맞지 않는다. 그래서 SG-40의 [다시 만들기] 하나로 모은다.
6. **미리보기는 캐시를 보지 않는다(BR364.1).** 캐시가 있으면 GET이 이미 done이라 [만들기]가 없다. 경합으로 적중하는 드문 경우에도 POST가 보내지 않으므로 비용이 생기지 않는다.
7. **설정을 두 섹션으로 나눈다(검토 Minor 1).** `briefing.json`을 판 2로 올리면, U35 코드로 되돌렸을 때 그 파일이 깨진 것으로 처리되어 프로필·리전·모델을 잃는다. 새 섹션이면 옛 코드가 무시하므로 양쪽으로 안전하다(팀 되돌리기 관행). 장부를 새 섹션으로 둔 것과도 같은 방식이다.
8. **카드 머리의 반응형은 interaction-spec과 조금 다르다(검토 Major 3).** 생성 정보를 오른쪽에 두려면 Header actions에 넣어야 한다. 좁은 폭에서 Cloudscape Header는 actions 묶음을 통째로 제목 아래로 내린다. 그래서 '생성 정보만 내려가고 단추는 오른쪽에 남는다'가 아니라 '둘이 함께 내려가고 단추가 그 줄 오른쪽 끝'이다. 직접 CSS로 둘을 떼는 것은 토큰 규칙과 정적 시험의 부담에 비해 얻는 것이 적다. 변경 줄은 interaction-spec에 있다.

## 7. 엔티티 관계 (entities.md에서 끌어냄)

```mermaid
erDiagram
    BriefingControls ||--o| ConsentRecord : "마지막 동의"
    BriefingControls ||--|| ConsentState : "맞대어 얻음"
    BriefingSettings ||--|| ConsentState : "지금 받는 곳"
    BriefingSettings ||--|| Recipient : "받는 곳"
    UsageLedger ||--|| Usage : "창 안을 셈"
    BriefingControls ||--|| Usage : "periodLimit"
    SampleBriefingFile ||--|{ SampleBriefing : "여섯 편"
    PreviewView ||--|| Usage : "싣는다"
```

글자 대체:
- BriefingControls(새 섹션)는 마지막 ConsentRecord를 하나 가질 수 있다.
- ConsentState는 그 기록과 BriefingSettings(U35 섹션)의 지금 받는 곳을 맞대어 얻는다. Recipient는 BriefingSettings에서 얻는다.
- Usage는 UsageLedger와 BriefingControls의 periodLimit으로 얻는다.
- SampleBriefingFile은 SampleBriefing 여섯 편을 담는다.
- PreviewView는 Usage를 싣는다.

## 8. 규칙 요약 (rules.md에서 끌어냄)

`rules.md` 끝의 요약 표와 같다. 묶음은 아홉이다.

| 묶음 | 내용 |
|---|---|
| BR361 | 기본 꺼짐과 켜기 |
| BR362 | 동의 |
| BR363 | 받는 곳 표기와 모달 |
| BR364 | 미리보기 |
| BR365 | POST 검사 순서 |
| BR366 | 횟수 |
| BR367 | 토큰 상한 |
| BR368 | 샘플과 시험 흉내 |
| BR369 | 카드 규격 |

## 9. 다음 단계로 넘기는 것

- **NFR Requirements·Design**
  - 기간 횟수 상한 기본값, 기간 일수, 상한 최댓값, 장부 길이 상한
  - 진입 몫 +400B
  - 지연 청크(`briefing-settings` 지금 3,134B / 4,096B에 스위치·모달이 더해짐 — 넘으면 동의 모달을 따로 뗌), `briefing` 경로(9,811B / 16,384B)
  - 미리보기 응답 크기와 시간, 장부 쓰기 시간
  - e2e 시간
- **경로 목표 95%**: 동의 상태·받는 곳 표기·창 셈의 순수 파일(NFR Design에서 이름을 정함).
- **Build and Test**
  - 카드 캡처(라이트·다크, AC6.5.4)
  - 실제 Bedrock 1회 확인: 요청자 승인, 최소 권한 프로필. 이 단위 뒤에 처음으로 할 수 있다.

## Assumptions & Open Questions

- [assumption] 장부와 `briefing-controls`의 쓰기는 app-settings 섹션 쓰기 큐를 쓴다. 그래서 설정 쓰기와 같은 원자성·깨진 파일 규칙을 따른다. NFR Design이 확인한다.
- [assumption] '자격 증명을 풀지 못해 서명 전에 끝남'은 U35의 `BriefingCredentialsError`(프로필 제공자가 던진 오류를 감싼 것)로 가른다. 서버가 돌려준 인증 오류는 그 밖의 오류 이름으로 온다. NFR Design이 SDK 동작으로 확인한다.
- [assumption] 모델 ID 앞머리의 지역 목록(`us.`·`eu.`·`apac.`·`jp.`·`au.`·`ca.`·`us-gov.`)은 2026-11 AWS 문서의 교차 리전 추론 프로필 앞머리다. NFR Design이 문서로 다시 확인한다. 판정은 목록에 기대지 않는다. single은 `anthropic.`으로 시작할 때뿐이고, 모르는 앞머리는 geography로 보아 한 리전이라고 적지 않는다(BR363.1, AC4.1.4 쪽으로 보수적). 목록은 모달 문구의 지역 이름에만 쓴다.
- [assumption] 샘플 브리핑 여섯 편의 문장은 코드 생성 단계에서 데모 묶음을 보고 쓴다. 여기서는 범위와 규칙만 정한다.
- 열린 질문: 없음.
