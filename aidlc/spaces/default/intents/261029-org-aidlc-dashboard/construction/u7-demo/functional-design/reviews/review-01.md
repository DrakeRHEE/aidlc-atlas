## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04 (요청서에 `Date for this review:` 줄이 없어 실행 환경의 오늘 날짜를 썼다)
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

BR54~BR60의 구조(샘플 데이터 완성, 대표 대상 계산, 8장면 재생, 역할 첫 화면, '샘플' 표기)는 분명하고, 대표 대상 고르기는 결정적이며, 보안 쪽(샘플 파일에 실제 정보 없음, 역할은 서버로 보내지 않음)도 대체로 맞다. 그러나 실제 코드와 대조하면 세 곳이 그대로는 구현되지 않는다. (1) AC1.4.1을 자동 시험으로 확인할 방법이 없고 그 값이 저장소를 어떻게 받았는지에 달려 있다. (2) 시연 패널이 놓일 "오른쪽 분할 패널"이 앱 틀에 없다. (3) 이 저장소 배지를 붙일 자리가 U3에 없고, 조직 목록에는 붙일 프로젝트 이름도 없다. 이 셋은 모두 설계 문서에 선언되지 않은 다른 단위 변경이거나 검증되지 않은 가정이라, 수정 뒤 재검토가 필요하다. Major가 3건이라 NOT-READY다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR54.2, functional-spec.md > 6절 첫 두 행 | Q1 B로 AC1.4.1(조직 3개 이상·프로젝트 5개 이상)은 이 저장소 자신의 기록에 기대는데, `playwright.config.ts`와 `vitest.config.ts`가 모두 `ATLAS_DEMO_SELF=off`로 돌아서 화면·서버 시험 어디에서도 이 기준이 확인되지 않는다. 설계는 "README에 적는다"로만 끝낸다. 또 세 번째 조직은 이 저장소의 `.git/config` origin(`DrakeRHEE`)에서 나온다(저장소 루트에 `atlas-workspace.json`이 없음). 그래서 zip으로 받았거나 origin이 없거나 포크한 복제본에서는 조직이 2개(자신은 미분류로 가서 미분류 2)가 되어 AC가 조용히 깨진다. | AC1.4.1을 확인하는 시험을 설계에 명시한다. 예를 들어 `listDemoSources(appRoot, { includeSelf: true })`에 시험용 임시 앱 루트(`.git/config`에 `https://github.com/demo-self/atlas-app` 같은 가짜 origin, `.claude` 하니스 폴더, 최소 인텐트 하나)를 넘겨 조직 3·프로젝트 5·하니스 2종·미확인 참여자·변경 요청 처리 인텐트를 서버 시험으로 확인한다. origin이 없을 때의 결과(조직 2개)와 그때 AC1.4.1 충족 여부를 BR54.2에 쓰고, 시연 전 점검(README 또는 `/demo` 안내)에서 확인하게 한다. 대안으로 저장소 루트에 고정 `atlas-workspace.json` 표지를 두는 것도 BR54.2에 비교해 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR56.1, BR56.4, BR56.2 마지막 문장, BR60.1 | BR56.1·BR59.1·functional-spec 5절은 "오른쪽 분할 패널(앱 틀)"과 "U1 앱 틀이 제공하는 분할 패널"을 전제하지만, `src/web/app-shell/ShellLayout.tsx`의 `AppLayout`에는 `splitPanel` 속성이 없고 `registry.ts`의 `UnitRegistration`에도 패널 등록 자리가 없다(`topBar`, `slots`, `useNotices`뿐). 패널을 열고 닫기·Esc 처리·포커스 복귀를 어디서 구현하는지 정해지지 않았다. 동시에 BR56.2와 BR60.1은 "다른 단위 파일은 고치지 않는다"고 말해, 필요한 U1 변경이 선언되지 않았고 규칙끼리 어긋난다. | 패널 위치를 정한다. (a) U1에 `splitPanel` 등록 자리(`registry.ts`와 `ShellLayout.tsx`에 더하기만)를 선언하고 그 변경을 "다른 단위 변경" 목록에 U3 슬롯과 함께 적거나, (b) U7이 `topBar`에서 패널을 직접 그리는 방식으로 바꾼다. 어느 쪽이든 BR56.2·BR60.1의 "다른 단위 파일은 고치지 않는다"를 실제 예외에 맞게 고치고, 모바일 폭 같은 좁은 화면에서의 패널 동작도 한 줄 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR58.2, functional-spec.md > 5절 "이 저장소 배지", Assumptions & Open Questions 첫 항목 | 배지 자리가 현재 코드에 없다. 가정이 말하는 `project.header.badges` 슬롯은 U3에 존재하지 않는다. 또 `Dashboard.tsx`의 `dashboard-org-table`은 조직 행(`orgKey`, 프로젝트 수, 인텐트 수)이라 "프로젝트 이름 옆" 배지를 붙일 프로젝트가 없다. 조직 행에 붙이면 다른 프로젝트가 섞인 조직 전체가 실제 기록처럼 읽힌다. 출처 판별(`ProjectSource`의 출처 id가 `demo:self`)을 화면이 쓰는 방법도 BR58.2에 없다. 이 가정은 BR 본문이 아니라 부록에만 있어 코드 생성 때 놓치기 쉽다. 또한 자기 기록은 배지 없는 화면(인물, 의사결정 목록, 비용 합계, 인텐트 목록)에도 섞여 들어와 '샘플' 표기가 거짓이 될 수 있다. | BR58.2를 구현 가능한 형태로 고친다. 배지는 프로젝트 이름이 실제로 보이는 곳(프로젝트 상세 머리, 인텐트 목록·탐색기의 프로젝트 열 등)에만 두고 대시보드 조직 표는 뺀다. 판별은 프로젝트 DTO의 `sources`에서 `demo:self` 포함 여부로 한다고 쓴다. U3에 더할 슬롯 이름·위치와 그 변경을 BR 또는 다른 단위 변경 목록(contract-summary C8 문단)에 올린다. 인물·의사결정·비용에 자기 기록이 섞인다는 사실을 샘플 모드 안내(화면 각주 또는 README 한 줄)로 알리고, 사람 이름이 실제 작성자임을 설계에 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/functional-spec.md > 5절 장면 표와 아래 주석 | 강조 대상 data-testid 값이 "코드 생성 때 고른다"로 비어 있다. 실제 값은 이미 정해져 있어 고정할 수 있다. 장면 3의 "첫 승인 점"은 `u4-graph-point`가 모든 점에 붙어 승인 점이라고 가리킬 수 없고, 장면 5의 `u5-share-bar` 계열은 모델별·하니스별 등 여러 목록에 걸쳐 모델별만 고르는 방법이 없다. 장면 1의 요약 카드는 `dashboard-card-orgs`처럼 id가 붙은 값이다. | 장면 표에 확정 testid를 쓴다(예: 1 `dashboard-card-orgs`, 2 `project-space-table`, 4 `u4-timeline`, 6 `u4-outputs`, 7 `u6-status-table`, 8 `u6-documents-table`). 3과 5는 해당 목록을 감싼 요소로 범위를 좁히거나, 못 쓰면 "이미 있는 것만 쓴다" 원칙을 완화해 그 두 곳에 더할 속성을 선언한다. 8장면 모두 testid를 찾는지 확인하는 시험은 지금처럼 유지한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR56.1 (route 틀), BR55.1 | `featuredIntentKey`는 `orders/default/261015-checkout-redesign`처럼 슬래시를 포함한다. `/intents/:intentKey`는 한 조각만 받으므로 `encodeURIComponent`로 인코딩해야 한다(U4·U5 `paths.ts`가 그렇게 한다). 설계는 `/intents/:대표 인텐트`로만 쓴다. | BR56.1에 "key는 `encodeURIComponent`로 인코딩해 경로를 만든다"를 쓰고, 이 규칙을 경로 시험 항목에 넣는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR55.2 | 실제 모드 자동 고르기가 "사람 의사결정 수(U4 집계)", "비용 기록이 있으면", "마지막 감사 기록 시각"을 쓰는데, 어떤 U4·U5 입구 함수가 이 값을 주는지, 마지막 감사 기록 시각을 어디서 얻는지가 없다. 결정성은 맞지만 구현자가 짐작해야 한다. | BR60.1에 쓴 입구(`costSummary`, `intentCosts`, U4 `index.ts`)에서 쓸 함수명과 마지막 활동 시각의 출처를 한 줄로 못 박는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR56.3, BR56.4 | 모드 전환이 끝났음을 어떻게 아는지(U1 `shell-switching`, `statusMeta.dataMode`)가 없어 이중 이동이나 이전 모드 데이터로의 이동이 생길 수 있다. Esc는 문서 전체에서 받는지 패널 안에서만 받는지 정해지지 않아, Cloudscape 모달·드롭다운·U4 출력 패널이 쓰는 Esc와 부딪친다. 시연 시작 때 패널로 포커스를 줄지도 BR56.1에 없다. 강조 알림은 aria-live polite라고 했으나 같은 문구가 반복될 때 다시 읽히는지도 언급이 없다. | BR56.3에 "`statusMeta.dataMode`가 바뀌고 `switching`이 끝난 뒤 한 번만 다시 이동"을 쓴다. BR56.4에 "Esc는 이미 처리된 이벤트(`defaultPrevented`)나 열린 모달에서는 무시, 그 밖에는 패널을 닫는다"와 "열릴 때 포커스는 패널 제목으로"를 쓴다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/rules.md > BR57.1 | 역할 첫 화면 이동에서 "한 번"의 단위(페이지 로드당)가 모호하고, 이동이 history에 쌓여 뒤로 가기에서 되돌아오는 함정이 생길 수 있다. | "페이지 로드당 한 번, `replace`로 이동"을 쓰고, 사생활 모드에서 localStorage가 막혔을 때는 선택만 메모리에 둔다는 기존 가장자리 규칙을 시험 항목에 넣는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/functional-spec.md > 6절 billing 행, Assumptions & Open Questions 둘째 항목 | billing 행이 "2.10.4 → '최신보다 낮음'"이라 썼다가 바로 "표시 없음에 유의"라고 스스로 뒤집는다. 이 저장소의 `.claude` 도구 정보 버전도 2.11.2로 orders와 같아, 샘플 모드에서 '최신보다 낮음'을 보여줄 사례가 어디에도 없다(Q1 A의 설명과 달라진 결과). | 6절 문구를 정리하고, 샘플 모드에 '최신보다 낮음' 사례가 없다는 사실과 U6 시험 기대값에 미치는 영향을 한 줄로 쓴다. 필요하면 billing에 Kiro 두 번째 클론 대신 현재 선택을 유지한다고 적는다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/functional-design/traceability.json > reverse (BR58.1, BR58.2) | BR58.1·BR58.2의 상태가 N/A이고 근거가 "요청자 요청" 문장뿐이다. 상위 스토리·요구사항(AC1.4.1, AC5.1.2 등)의 '데모 모드' 표현은 그대로라 상위 문서와 화면 용어가 어긋나고, 이 어긋남을 추적할 곳이 없다. 영향받는 U1~U6 `messages.ts` 13곳, 시험 5파일, e2e 3파일, README를 가리키는 C19 같은 역방향 항목도 없다. | reverse 행에 Q3 답 id를 근거로 적고, "상위 문서의 '데모 모드' = 화면의 '샘플 모드'" 용어 대응을 사양에 한 줄 남긴다. BR58.1의 영향 범위(변경할 messages 키 수, 시험·README 파일 목록)를 열거해 코드 생성 단계의 확인표로 쓴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조: `src/web/app-shell/ShellLayout.tsx`, `registry.ts` | `AppLayout`에 `splitPanel` 없음, `UnitRegistration`에 패널 자리 없음 | 두 번째 Major의 근거 |
| 코드 대조: `Dashboard.tsx` `dashboard-org-table` | 조직 행만 있고 프로젝트 이름·슬롯 없음, `project.header.badges` 슬롯 없음 | 세 번째 Major의 근거 |
| 코드 대조: `playwright.config.ts`, `vitest.config.ts` | 모두 `ATLAS_DEMO_SELF=off` | 첫 번째 Major의 근거 |
| 코드 대조: `config.ts`, `demo-sources.ts`, `record-reader/remote.ts` | 자기 저장소는 `.git/config` origin으로 조직이 정해짐 | 조직 수가 복제본에 따라 달라짐 |
| `'데모'` 검색 | `messages.ts` 13곳, 시험 5파일 9곳, e2e 3파일, README, 그 밖의 `src` 코드에는 없음 | BR58.1의 "messages 값만 고친다" 범위는 맞음 |
| 기존 data-testid 대조 | 장면 1·2·4·6·7·8은 쓸 수 있는 값이 있고, 3·5는 범위 좁히기가 필요 | 네 번째 Minor |
| 기록 대조: 자기 저장소 `.claude/tools/data/aidlc-stamp.json` | frameworkVersion 2.11.2 (orders와 같음) | '최신보다 낮음' 사례 없음 |

### Summary

U7의 규칙 자체는 일관되지만, AC1.4.1 확인 방법(시험은 모두 자기 기록을 끄고 돌며 조직 수는 복제본의 origin에 달림), 앱 틀에 없는 분할 패널, U3에 없는 배지 자리 세 가지가 선언되지 않은 가정이거나 사실과 어긋나 그대로는 구현할 수 없다. 이 셋을 고치고 장면 강조 대상을 확정하면 재검토에서 READY가 될 수 있다.

### Assumptions & Open Questions

None.
