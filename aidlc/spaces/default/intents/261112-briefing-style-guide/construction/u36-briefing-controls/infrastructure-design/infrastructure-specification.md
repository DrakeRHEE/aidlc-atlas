# 인프라 명세 — U36 u36-briefing-controls

> 입력:
> - 이 단위 NFR 설계 `nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `logical-components.md`(LC-1~LC-31)
> - `inception/domain-design/components.md`(BriefingSettingsStore, BriefingService, BriefingScreens)
> - 기능 명세 `functional-design/functional-spec.md`, 계약 C50~C53
> - 팀 관행 Deployment
>   - 로컬 실행만 하고, 127.0.0.1에 바인딩한다.
>   - AWS 자격 증명은 전용 최소 권한 프로필로 쓴다. 기본(관리자) 프로필은 쓰지 않는다.
>   - 시연 태그는 CI가 녹색인 커밋에만 붙인다.
> - U35 인프라 명세(README의 세 부분 `bedrock:InvokeModel` 정책, `.gitignore` 세 줄)
>
> **AWS 자원은 만들지 않는다.** 이 단위는 실제 모드 브리핑을 켤 수 있게 할 뿐이다. 호출은 U35의 클라이언트와 요청자의 전용 프로필로 한다. IAM 정책도 U35 README 그대로다.

## 1. 앱 데이터 폴더 (실행 환경)

| 파일 | 만드는 곳 | 내용 | 되돌리기 |
|---|---|---|---|
| `briefing.json`(U35) | settings-store | profileName·region·modelId, 판 1 | 모양 그대로(RD-2 불변식) |
| `briefing-controls.json`(새) | controls-store | enabled·periodLimit·consent, 판 1 | 옛 코드는 무시 |
| `briefing-usage.json`(새) | usage-ledger | sentAt 목록(많아야 200), 판 1 | 옛 코드는 무시 |
| `*.broken-<시각>.json` | app-settings 공통 | 깨진 파일을 옆으로 옮긴 것 | 그대로 둠 |

- 쓰기는 app-settings 섹션 쓰기(원자적, 권한 600)다.
- 폴더 위치는 `ATLAS_DATA_DIR` 또는 OS 앱 데이터 경로다. U2 그대로다.
- 저장소에는 아무것도 들어가지 않는다. 앱 데이터 폴더는 저장소 밖이다.

## 2. 저장소에 들어가는 것

| 파일 | 내용 | 확인 |
|---|---|---|
| `demo/briefing-samples.json`(새) | 고정 샘플 여섯 편, 데모 데이터만(project.md Forbidden) | 데모 세계 검사(SD-6), 크기 ≤ 32KB |
| `README.md` | 아래 다섯 곳(검토 Minor 2) | 링크·문구 검토(Build and Test에서 README 링크 열기) |

README에서 고칠 곳:
- 50행 '안에 있는 것' 목록에 `briefing.json`, `briefing-controls.json`, `briefing-usage.json`을 더한다.
- 254행 '늘 꺼져 있다 … 다음 판에서'를 '실제 모드는 기본 꺼짐이고, 설정에서 켠다'로 바꾼다. 샘플 모드는 고정 샘플이다.
- 257행 `ATLAS_E2E_FAKE_BRIEFING`은 '샘플 데이터 위에서 실제 모드 통제를 가짜 모델로 흉내 냄'으로 바꾼다. 실제 모드에서 듣지 않는 것은 그대로다.
- 261행 '지금 판에서는 꺼져 있다 … 다음 판에서'를 켜기·동의·미리보기·횟수 상한(하루 20회 기본, 최대 200) 설명으로 바꾼다.
- 브리핑 절에 계정 번호를 확인하지 않는다는 한 줄을 더한다(SD-7).

`.gitignore`는 바꾸지 않는다. 요청자의 참고 문서, `.DS_Store`, 작업 폴더는 U35에서 이미 막았다.

## 3. 실행 설정

- 새 환경 변수는 없다. `ATLAS_E2E_FAKE_BRIEFING`(시험 전용)은 뜻만 넓어진다. 샘플 데이터 모드에서 실제 모드 통제를 흉내 낸다(BR368.8). 실제 모드에서는 무시한다.
- 실제 모드에서 브리핑을 쓰려면 요청자가 세 가지를 한다.
  1. 설정에 전용 프로필 이름·리전·모델을 넣는다(U35).
  2. 스위치를 켜고 동의 모달에서 동의한다(U36).
  3. [만들기] → 미리보기 → [보내기]를 누른다.

## 4. 시험 실행 환경 (e2e)

| 서버 | 포트 | 앱 데이터 | 이 단위에서 보는 것 |
|---|---|---|---|
| 첫 서버(지금 그대로) | 4781 | 임시 폴더, 실행마다 비움 | 샘플 모드: 고정 샘플, 샘플 없는 범위 |
| 둘째 서버(지금 그대로, `ATLAS_E2E_FAKE_BRIEFING=1`) | 4782 | 임시 폴더, 실행마다 비움 | 흉내: 설정 세 상태, 동의 모달, 미리보기 모달, 만들기, 횟수 경고 |

- `playwright.config.ts`의 서버 구성은 바꾸지 않는다. 바꾸는 것은 주석 하나다. 지금 "첫 서버는 브리핑을 꺼 둔다"고 적혀 있는데, U36 뒤에는 "첫 서버는 샘플 모드(고정 샘플), 둘째 서버는 흉내"로 고친다.
- 둘째 서버의 앱 데이터 폴더는 실행마다 한 번 비워진다. 명세마다 비워지지는 않는다.
- **둘째 서버의 상태 나누기(검토 Major 2).** 명세는 작업자 1로 차례로 돈다. 동의를 지우는 API는 없다(BR361.3).
  - **공용 도우미:** `tests/e2e/helpers/briefing.ts`(새)에 둘을 둔다.
    - `enableFakeBriefing(request, { periodLimit })`: 지금 설정을 GET해 consentFor를 채운 PUT `{enabled: true, consentAccepted: true, consentFor, periodLimit}`이다. 프로필 이름이 비어 있으면 같은 PUT에 지어낸 이름 `atlas-e2e-demo`를 넣는다. 빈 프로필로는 켤 수 없기 때문이다(BR361.2). 흉내의 가짜 포트는 프로필을 쓰지 않는다.
    - `resetFakeBriefing(request)`: PUT `{enabled: false, periodLimit: 200, modelId: 기본값}`이다.
  - **U33·U35 명세:** 둘째 서버를 쓰는 명세는 `beforeEach`에서 `enableFakeBriefing(…, { periodLimit: 200 })`, `afterEach`에서 `resetFakeBriefing`을 부른다. U36 뒤 기본 꺼짐 때문에 바뀌는 앞 절차다. 단언 수는 그대로이고, 이유를 코드 요약에 적는다.
  - **U36 명세의 동의 모달 장면:** 앞 명세가 이미 동의했을 수 있다. 그래서 '동의 없음'(none)이 아니라 needs-renewal(모델을 바꿈)로 모달을 띄운다. 모달 내용과 흐름은 같다. none 상태의 모달은 화면 단위 시험이 본다.
  - **보내기 장면:** `periodLimit: 200`으로 켠 뒤 한다. 앞 명세가 남긴 장부 수와 상관없다.
  - **횟수 경고 장면:** GET의 `usage.used`를 읽어 `periodLimit`을 그 값으로 PUT한 뒤 만든다. 그러면 다음 만들기가 막힌다. 앞 명세가 남긴 수에 기대지 않는다.
  - **U36 명세의 `afterEach`:** `resetFakeBriefing`이다. 뒤에 이 서버를 쓰는 명세가 생겨도 첫 상태가 같다.
- **첫 서버(샘플 모드)의 바뀌는 기대(검토 Major 1).** U36 뒤 샘플 모드에는 '켜는 방법' 링크가 없다.
  - 샘플이 있는 범위는 ready([만들기])이고, 없는 범위는 '샘플 없음' 문구다(BR368.3, BR369.6).
  - 그래서 U32 `tests/e2e/u32-anomalies/anomalies.spec.ts`가 첫 서버에서 단언하던 `anomaly-enable-link`(61·95·137행)는 그대로 둘 수 없다. 대상은 `orders/default`, `checkout-redesign`이다.
  - 이 단언들은 둘째 서버의 꺼진 상태로 옮긴다. `resetFakeBriefing` 뒤 실제 모드 흉내의 off + 켜는 방법 링크다. 첫 서버에는 샘플 상태(ready·샘플 없음)를 보는 단언으로 바꾼다. 단언 수는 그대로다.
- **다른 명세 훑기:** 코드 생성 첫 단계에서 `tests/e2e/` 전체를 훑는다. 브리핑 카드의 꺼진 상태나 켜는 링크를 단언하는 곳이 대상이고, U39~U41·U43 명세를 포함한다. 같은 방식으로 옮긴다.

## 5. 바깥 호출

- 자동 시험과 CI는 Bedrock을 부르지 않는다. 서버 시험은 `installNoNetwork()`를 쓴다.
- e2e는 가짜 포트와 샘플만 쓴다. CI에는 AWS 자격 증명이 없다(그대로).
- 실제 Bedrock 1회 확인은 Build and Test에서 요청자 승인으로만 한다(NFR12.361 네 단계).

## 6. Build and Test 준비 (검토 Minor 3)

**실제 Bedrock 1회 확인**

| 항목 | 내용 |
|---|---|
| 앱 데이터 폴더 | 요청자의 실제 앱 데이터 폴더(OS 기본 경로)다. 실제 데이터 모드이고, 저장소 밖이다 |
| 프로필 | 요청자가 전용 최소 권한 프로필이 있는지 확인한다. README의 세 부분 `bedrock:InvokeModel` 정책이다. lead가 AWS 명령을 대신 돌리지 않는다. 기본(관리자) 프로필은 쓰지 않는다 |
| 순서 | 전송 허용 확인·기록 → 사실 묶음 고르기 → 설정에 프로필·리전·모델 → 켜기·동의 → [만들기] → 미리보기 확인 → 요청자 승인 → [보내기] 1회 |
| 남는 것 | 요청자의 앱 데이터 폴더에 넷이 남는다. 동의 기록(`briefing-controls.json`), 장부 한 줄(`briefing-usage.json`), 받는 곳(`briefing.json`), 브리핑 캐시 한 건(`briefings/`)이다. 저장소에는 아무것도 들어가지 않는다. 원하면 끄고 `briefings/`를 지운다(README) |
| 기록 | 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 Build and Test 기록에 둔다 |

**캡처 표(AC6.5.4)**
- 샘플 모드로만 찍고, git이 무시하는 `test-results/` 아래에 둔다.
- 대상은 브리핑 카드다. 라이트·다크 × 1280px·좁은 폭(머리 배치, BR369.1)이고, 동의·미리보기 모달은 흉내 서버에서 찍는다.
- 기록에는 표(화면·폭·테마)와 파일 이름·해시만 남긴다.
