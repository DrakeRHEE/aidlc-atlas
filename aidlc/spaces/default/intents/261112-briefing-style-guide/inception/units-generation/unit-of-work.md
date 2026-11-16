# 작업 단위 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/domain-design/components.md`(새 구성 요소 9, 기존 변경 27)·`decisions.md`(ADR-001~009), `inception/requirements-analysis/requirements.md`(우선순위, 작업 순서 제약, 빼는 순서), `inception/user-stories/stories.md`(US1~US13, 56개), `units-generation-questions.md`(Q1 A — 17단위, Q2 A — 특이점 먼저, 그다음 얇은 실, 분해안 Approve Plan), 확정 팀 관행 `inception/practices-discovery/team-practices.md`.
>
> 번호는 직전 인텐트의 U29 다음인 **U30부터**다. 폴더(`construction/<단위 이름>/`)와 단위 이름은 `u{n}-{설명}`이다. 이 문서는 단위의 경계·책임·종류만 정한다. 만드는 순서와 Bolt 묶음은 Delivery Planning이 정한다. 범위가 `classic`(뼈대 끔)이라 첫 단위를 통합 조각으로 만들 의무는 없다(team.md Walking Skeleton).
>
> 배포 모델은 모든 단위가 **embedded**다. 지금처럼 서버·웹 빌드 하나에 들어가고 `npm start` 한 번으로 뜬다(team.md Deployment). 단위마다 따로 배포하지 않는다.

## 단위 목록

| Unit ID | Directory | Kind | 크기 | 우선순위 | 스토리 | 주요 구성 요소 |
|---|---|---|---|---|---|---|
| U30 | u30-shared-helpers | library | M | Must | US8.1 | snapshot(withStableSnapshot), app-shell(useResource), server-u3·u4·u5·u6·u10, web-u4·u5·u6·u8 |
| U31 | u31-read-robustness | service | L(2026-11-14 M에서 바뀜, U31 기능 설계 Q10 A) | Must | US7.1, US7.2, US7.3, US7.4, US7.5 | reread-manager, snapshot(SourceFreshness), record-reader, server-entry, AnomalyDetector(시간 기준) |
| U32 | u32-anomalies | service | L | Must | US1.1, US1.2, US1.3, US1.4, US1.5 | AnomalyDetector, record-reader(DeferredDecisionRow), AnomalyApiReader, BriefingScreens(특이점 목록), web-u3·u4 자리 |
| U33 | u33-briefing-thread | service | L | Must | US2.1, US3.1, US3.2, US3.3, US3.4, US4.6 | FactPackBuilder, BriefingVerifier, BedrockGateway(포트 + 가짜), BriefingService, BriefingScreens(기본 카드), app-settings(캐시 폴더) |
| U34 | u34-briefing-privacy | service | M | Must | US2.2, US2.3, US2.4 | FactPackBuilder(허용 목록·정리·가명·오래됨·사람 사실), BriefingService(재료 모음의 사람·오래됨, 가명표 보관, 실명 되돌리기), BriefingVerifier(가명 가림), 지시문(가명 줄), BriefingScreens(안내 한 줄), server-entry(U3 사람 문) — 2026-11-16 U34 기능 설계에서 바뀜 |
| U35 | u35-bedrock-client | service | M | Must | US3.5, US3.6, US4.3, US4.5 | BedrockGateway(실제 클라이언트), BriefingService(추정 비용·로그), BriefingSettingsStore(프로필·리전·모델), BriefingScreens(실패 상태·설정 부분), web-u2 |
| U36 | u36-briefing-controls | service | L | Must | US3.7, US4.1, US4.2, US4.4, US6.5 | BriefingSettingsStore(켜짐·동의), BriefingService(검사 순서·상한·횟수·샘플), BriefingScreens(동의·미리보기 모달, 카드 규격) |
| U37 | u37-style-foundation | ui | L | Must | US5.1, US5.2, US5.3, US5.4 | visual-kit(토큰·색), SG-7의 11개 파일이 있는 화면 단위, 정적 스타일 시험 |
| U38 | u38-shared-components | ui | M | Must | US6.1, US6.2, US6.3, US6.4 | app-shell(페이지 틀·폭), visual-kit(히어로·칩·배지·표, TableViewToggle) |
| U39 | u39-screens-shell-dashboard | ui | M | Should (US9.1은 Must) | US9.1, US9.2 | app-shell(상단 표시줄 접힘), web-u7(샘플 안내), web-u3(대시보드), web-u8(히어로), web-u10(절감 카드) |
| U40 | u40-screens-intent-detail | ui | M | Should (US9.3은 Must) | US9.3, US9.4, US9.5, US9.6 | web-u4(요약·타임라인·의사결정), web-u1(머리·PhaseStrip), web-u10·web-u9·web-u6(요약 탭 칸·버전 줄), app-shell(MetricCard `numberSize`, 공용 `phase-progress.ts`) — 2026-11-16 U40 기능 설계에서 바뀜 |
| U41 | u41-screens-reports-cost | ui | M | Should | US9.7, US9.8 | web-u8(보고·내보내기·히트맵), web-u5(비용), web-u4(그래프 점 글자 색), web-u7(시연 장면 5), app-shell(히트맵·점 글자 색 토큰) — 2026-11-16 U41 기능 설계에서 바뀜 |
| U42 | u42-screens-lists-settings | ui | M | Should | US9.9, US9.10, US9.11, US9.12, US9.13 | web-u9, web-u6, web-u3(사람), web-u1, web-u2 |
| U43 | u43-space-status-glossary | service | M | Should | US10.1, US11.1, US11.2 | AnomalyDetector(팀 상황 수), BriefingScreens(SpaceStatusCards), Glossary, visual-kit(GlossaryPopover), FactPackBuilder(용어 id) |
| U44 | u44-org-briefing | service | S | Could | US3.8 | BriefingService·FactPackBuilder(조직 범위), BriefingScreens(OrgBriefingLine) |
| U45 | u45-briefing-export-diff | service | M | Could | US13.1, US13.2 | web-u8(내보내기), BriefingService(직전 브리핑 비교) |
| U46 | u46-empty-states | ui | M | Could | US12.1 | empty-states, 해당 화면 단위 |

종류의 뜻: `service`는 실행되는 서버·화면 기능(이 앱에서는 서버 코드와 그 화면을 함께 가진 단위), `ui`는 화면 표면만 바꾸는 단위, `library`는 다른 단위가 쓰는 공용 코드다. 이 앱은 실행 파일 하나라 "service" 단위도 따로 배포하지 않는다.

## 단위별 정의

### U30 u30-shared-helpers — 공통 헬퍼 (library, M)

- **설명**: 웹 데이터 로딩을 `useResource(key, load)` 하나로, 서버의 "같은 스냅샷 확인 후 동기 계산" 루프를 `withStableSnapshot()` 하나로 모은다(CR-6·CR-7).
- **경계**: snapshot과 app-shell에 헬퍼를 두고, 옮길 곳(서버 u3·u4·u5·u6·u10의 재시도 루프 약 9벌, 웹 "TWIN FILE" 두 쌍과 U4·U6 `use-load`)을 옮긴다. 새 특이점·브리핑 코드는 이 단위가 만들지 않는다.
- **책임**: 옮긴 곳의 동작·응답 모양 불변(FR8.3), 기존 시험의 단언 수 유지.
- **구현 메모·제약**: AC8.1.5("새 특이점·브리핑 코드는 처음부터 두 헬퍼를 쓴다")는 이 단위의 규칙으로 정하고, U32·U33·U43의 코드 요약이 따르는지 확인한다(story-map 교차 행). 헬퍼 파일 둘은 경로 95% 목표를 지닌다(새 순수에 가까운 공용 코드). 도메인 설계 검토 R-02대로 서버 단위 u3·u4·u5·u6·u10이 snapshot의 헬퍼에 의존한다.

### U31 u31-read-robustness — 읽기 견고성 (service, M)

- **설명**: 한 출처가 실패해도 마지막 정상 데이터를 오래됨과 함께 유지하고(CR-1), 실패 출처의 커서를 유지하며(CR-2), 감사 파일 바이트 상한·끝 N KB 검증(CR-3), 상태·인텐트·스페이스 문서 크기 상한(CR-4), unhandledRejection 로그 규칙(CR-5)을 더한다.
- **경계**: reread-manager, snapshot(SourceFreshness), record-reader, server-entry. AnomalyDetector의 시간 기준을 "오래된 출처는 마지막 정상 읽기 시각"으로 바꾸는 부분(AC7.1.2)도 이 단위가 맡는다.
- **책임**: 오래됨 값이 스냅샷 한 곳에서 나오고, 화면·특이점이 같은 값을 쓴다(ADR-008).
- **구현 메모·제약**: AC7.1.2가 특이점 계산을 확인하므로 U32 뒤에 온다(의존 문서). 상한 값·N은 FD다. 읽기 전용은 그대로다. 출처 일부 실패의 기존 화면 표시(`meta.partial`)와 응답 모양은 더하기만 한다(NFR5).

### U32 u32-anomalies — 특이점 (service, L)

- **설명**: 여덟 종류의 특이점을 기존 값으로 규칙 판정하고, 인텐트·스페이스·조직 범위의 목록과 API를 내며, 브리핑이 꺼진 자리(팀 상세·인텐트 요약 탭)에 특이점 목록을 보인다.
- **경계**: 새 폴더 `src/server/u11-briefing/`(AnomalyDetector)와 `src/web/u11-briefing/`(AnomalyList, 꺼진 상태의 카드 자리, AnomalyApiReader)를 만든다. record-reader에 deferred-backlog "결정 필요" 행 읽기(stat 후 크기 상한, 제목·위치만)를 더한다. web-u3·u4에 자리 셋(팀 상세 브리핑 자리, 요약 탭 브리핑 자리, 대시보드 리드 영역의 조직 특이점 개수)을 더한다.
- **책임**: 판정 파일은 순수(경로 95%), 같은 입력이면 같은 결과, 결정 대기를 대신 결정하지 않음, 0건과 읽지 못함의 구분.
- **구현 메모·제약**: 서버 코드는 처음부터 `withStableSnapshot()`을 쓴다(U30). 새 폴더 경계를 `eslint.config.js`에 더한다(서버: 앞 번호 단위의 문만, 웹: web-u3·u4가 u11-briefing을 가져오지 않음 — 자리 등록만). 새 화면 코드는 직접 CSS를 두지 않고 Cloudscape 부품만 쓴다(U37과 병행해도 정적 시험과 부딪치지 않게). 지연 청크(이름 FD)로 불러와 진입 한도를 지킨다. 임계값·심각도·겹침 합치기 규칙은 FD다. 규칙 메시지와 PATH_TARGETS 설명에는 `u11-briefing` 전체 이름을 쓴다(도메인 설계 검토 R-05).

### U33 u33-briefing-thread — 얇은 실 (service, L)

- **설명**: 특이점 위에서 가짜 클라이언트로 흐름 나머지를 끝까지 잇는다: 사실 묶음(구조·출처·해시) → 생성 요청(POST, Origin 검사) → 응답 검증(근거 id·숫자) → 캐시(앱 데이터 폴더의 항목 파일, 동시 요청 합치기) → 브리핑 카드(다섯 항목, 근거 펼침, 버린 수, 남은 문장이 적을 때의 정직한 표시)(팀 관행 Q9 A, Q2 A).
- **경계**: FactPackBuilder(기본 구조), BriefingVerifier, BedrockGateway(포트와 가짜 구현만 — 실제 SDK는 U35), BriefingService(생성·조회·캐시·합치기), BriefingScreens(기본 카드, Cloudscape 부품만), app-settings(캐시 폴더 쓰기).
- **책임**: 사용자가 누를 때만 생성, 언어별 캐시, 같은 내용이면 자동 다시 읽기 뒤에도 다시 부르지 않음(캐시 키에 snapshotId 없음, ADR-005), 실패는 캐시하지 않음.
- **구현 메모·제약**: `eslint.config.js`에 Bedrock 클라이언트 패키지 가져오기를 BedrockGateway 한 파일 밖에서 막는 규칙을 이 단위가 미리 더하고, `checkEntryTexts`에 클라이언트 식별 문자열을 더한다(AC4.6.3·4.6.4). e2e가 서빙된 앱에서 가짜 클라이언트를 쓰는 방법(시험 전용 설정)은 FD가 정한다. 기본 실행에서 켜지지 않아야 한다. 사실 묶음 생성·응답 검증 파일은 순수(경로 95%). 숫자 추출 규칙은 FD다. 카드 규격의 완성(엷은 배지 등)은 U36이다.

### U34 u34-briefing-privacy — 사실 묶음의 개인정보와 오래됨 (service, M)

- **설명**: 사실 묶음에서 기록 원문을 빼고(허용 목록·자유 글 정리), 사람 값을 늘 가명으로 바꾸며, 오래된 범위를 오래됨·기준 시각으로 싣는다. 화면에 보낼 때 가명표로 실명을 되돌린다.
- **경계**: FactPackBuilder(허용 목록, 길이·문자 제한, 가명표), BriefingService(되돌리기, 가명 상태 캐시 저장), SourceFreshness 읽기(U31).
  - 변경(2026-11-16, U34 기능 설계 Q1~Q5 A): 사람별 사람 결정 수를 '사람 N' 사실로 더한다(Q1 A). 그 재료로 U4 결정 이벤트와 U3 사람 목록을 읽는다. 사람 목록은 main.ts가 넘기는 새 문이다.
  - 경계는 셋 더 넓어진다. BriefingVerifier는 가명 속 숫자를 가린다(BR348.1). 지시문에는 가명 한 줄과 판 `u34-1`을 더한다(BR343.2). BriefingScreens는 가명표가 없는 이전 브리핑에 안내 한 줄을 보인다(BR347.3, Q5 A).
  - 근거는 `construction/u34-briefing-privacy/functional-design/functional-spec.md` 1절이다.
- **책임**: 원문·실명 0건 시험(표본), 지시문이 담긴 행 제목은 데이터 값으로만, 같은 입력이면 같은 가명 번호, 실명 스위치 없음.
- **구현 메모·제약**: 가명표는 서버 메모리에만(ADR-006). 허용 목록·상한·정렬 규칙은 FD다. 이 단위가 끝나기 전에는 실제 데이터로 바깥을 부르지 않는다(실제 호출 확인은 Build and Test의 수동 1회 — 팀 관행 Q3 B).

### U35 u35-bedrock-client — 실제 Bedrock 클라이언트와 실패 (service, M)

- **설명**: BedrockGateway에 실제 클라이언트(서버 전용 의존 하나)를 넣고, 구조화 출력·effort·토큰 상한·시간 제한을 싣는다. 실패를 결과 코드로 나누고(거부·시간 초과·자격 증명·형식·그 밖의 서비스 오류), 생성 정보(시각·모델·추정 비용)를 보인다. 설정에 프로필 이름·리전·모델을 두고 README에 최소 권한 프로필 안내를 적는다. 호출·오류 로그는 숫자와 코드만 남긴다.
- **경계**: BedrockGateway(실제 구현), BriefingService(추정 비용·로그), BriefingSettingsStore(프로필·리전·모델), BriefingScreens(실패 상태, 생성 정보, 설정의 브리핑 부분), web-u2(설정 화면에 직접 배치).
- **책임**: 키 값 미저장(secret-guard 방향), 단가를 모르면 "모름", 오류 메시지 원문이 로그에 0건.
- **구현 메모·제약**: 클라이언트 선택·effort 기본값·상한·시간 제한·단가 원천은 NFR Design이 실측해 정한다. `package-lock.json`을 함께 커밋한다. `npm audit` high 이상 0건, moderate 이하는 개수·이름을 기록한다(팀 관행 Q2 A). 진입 금지 문자열 검사가 통과해야 한다. web-u2만 `u11-briefing`을 가져오도록 ESLint 블록을 더한다(도메인 설계 검토 R-03). 시험은 가짜 클라이언트만 쓴다.

### U36 u36-briefing-controls — 동의·미리보기·상한·샘플·카드 규격 (service, L)

- **설명**: 실제 모드의 기본 꺼짐과 첫 동의 모달, 보내기 직전 미리보기 모달, 토큰·횟수 상한과 횟수 장부, 샘플 모드의 고정 샘플 브리핑, 브리핑 카드 규격(SG-40~43)을 완성한다.
- **경계**: BriefingSettingsStore(켜짐·동의 기록), BriefingService(검사 순서 전체, 상한, 횟수, 샘플), BriefingScreens(ConsentModal, PreviewModal, 카드 규격·"다시 만들기" 동작), `demo/` 고정 샘플 파일.
- **책임**: 검사 순서(interaction-spec 1.5), 보낸 호출만 셈, 샘플 모드는 동의·호출 없음(mockups Q7 A), 카드는 중립 색과 엷은 "AI 생성" 배지.
- **구현 메모·제약**: 엷은 배지 무게는 U38의 것을 쓴다. 미리보기는 가명 상태 묶음을 보인다(U34). 동의를 다시 묻는 조건, 계정 확인 방법, 샘플 범위는 FD다. 고정 샘플은 데모 데이터만 담는다(project.md Forbidden).

### U37 u37-style-foundation — 토큰과 색 (ui, L)

- **설명**: 간격 7단계·글자 7단계 토큰 파일을 만들고, 앱의 직접 CSS 값(margin·padding·gap, `font-size`)을 토큰으로 옮기며, hex·rgb를 두 파일 밖에서 없애고(SG-7의 11개 파일), 남은 색 충돌 셋을 없애고, 정적 시험이 이를 막게 한다.
- **경계**: visual-kit(토큰 파일, 의미 색), 값이 있는 모든 화면 단위의 CSS·TS 파일, 정적 스타일 시험(직전 인텐트 의미 색 시험 확장).
- **책임**: 허용 목록 0개, 허용 예외 둘(테두리 1px, 배지·칩 0 6px), 허용 목록에 더하려면 요청자 승인(팀 관행 Q7 A).
- **구현 메모·제약**: 숫자의 의미·값은 바꾸지 않는다. 화면 모양 변화로 기존 시험 기대값이 바뀌면 이유를 코드 요약에 남기고 단언 수를 유지한다. 토큰은 CSS 변수라 진입에 들어가므로 크기를 CI 숫자로 잰다(팀 관행 Q8 A). 새 색 값은 U28의 겹침 조건 (d)(e)로 고른다(FD).

### U38 u38-shared-components — 공통 부품 (ui, M)

- **설명**: 모든 화면의 페이지 머리와 본문 최대 폭 1440px(SG-13·14), 히어로 카드·델타 칩(SG-17~21), 배지 두 무게와 대비(SG-22·23), 표 규칙(SG-25~28), TableViewToggle(mockups Q4 A)을 공용 부품에서 고친다.
- **경계**: app-shell(페이지 틀·폭), visual-kit(HeroMetricCard, Sparkline, DeltaChip, 배지 넷, 표 도우미, TableViewToggle).
- **책임**: 같은 부품을 고쳐 모든 화면이 함께 바뀜, 대비 시험(4.5:1, 라이트·다크).
- **구현 메모·제약**: 카드 높이 상한, "크게 늘어남"의 직전 값 기준은 FD다. U18 카드 규격의 구조는 다듬기만 한다. 히어로 카드 수는 4장 그대로다.

### U39 u39-screens-shell-dashboard — 상단 표시줄과 대시보드 (ui, M)

- **설명**: 상단 표시줄 1024px 미만 접힘과 샘플 안내 교체(US9.1), 대시보드 재배치(리드 → 히어로 → 8:4 두 줄, US9.2)와 절감 추정 금액 크기.
- **경계**: app-shell(상단 표시줄), web-u7(샘플 안내), web-u3(대시보드 배치), web-u8(히어로 "표로 보기"), web-u10(절감 카드).
  - 변경(2026-11-15, U39 기능 설계 검토): web-u2(상단 표시줄의 스위치·설정 메뉴 접힘)와 web-u4(대시보드 최근 의사결정 부품 `RecentDecisions` 하나, SG-38)를 더한다. U40은 인텐트 상세 쪽 web-u4만 고친다. 근거는 `construction/u39-screens-shell-dashboard/functional-design/functional-spec.md` 2절이다.
- **책임**: 900px 한 줄, 컨테이너 간격 20px, 열 높이 차이 50% 이하.
- **구현 메모·제약**: 대시보드의 새 자리(조직 요약 줄, 팀 상황 줄)는 채우는 단위(U44·U43)가 더하고, 이 단위는 순서만 맞춘다. README의 샘플 안내 문구를 고친다.

### U40 u40-screens-intent-detail — 인텐트 상세 (ui, M)

- **설명**: 머리를 `KeyValuePairs` + 가로 단계 띠로 낮추고(US9.3), 요약 탭 KPI 줄(US9.4), 타임라인(US9.5), 의사결정 그래프·피드(US9.6)를 다듬는다. 단계 띠는 페이즈 다섯을 그려서 이름을 StageStrip에서 PhaseStrip으로 바꿨다(2026-11-16, U40 기능 설계).
- **경계**: web-u4.
  - 변경(2026-11-16, U40 기능 설계): 다음을 더한다. 근거는 `construction/u40-screens-intent-detail/functional-design/functional-spec.md` 2절이다.
    - web-u1: 인텐트 상세 머리 `IntentDetailHeader`. 조직 탐색 상세 판과 함께 쓰는 부품이다.
    - web-u10: 요약 탭 지렛대 칸.
    - web-u9: 요약 탭 추적 칸.
    - web-u6: 요약 탭 버전 줄.
    - app-shell `MetricCard`의 선택 속성 `numberSize`.
    - app-shell 공용 순수 파일 `visual/phase-progress.ts`(페이즈 이름 맞춤). U1 단계 띠와 U4 간트 묶음이 함께 쓴다.
- **책임**: 머리 높이 절반 이하, 기존 머리 시험 내용의 이전, U17 간트 묶음 구조 유지, 그래프 키보드 동작 유지.
- **구현 메모·제약**: 요약 탭 맨 위의 브리핑 자리(U32)는 위치만 지킨다.

### U41 u41-screens-reports-cost — 보고와 비용 (ui, M)

- **설명**: 보고의 내보내기 하나(ButtonDropdown), 숫자 단계, 히트맵 5단계(US9.7)와 비용의 도넛 기본·"표로 보기"·조각 6 + 기타·비중 막대(US9.8).
- **경계**: web-u8, web-u5.
  - 변경(2026-11-16, U41 기능 설계): 다음을 더한다. 근거는 `construction/u41-screens-reports-cost/functional-design/functional-spec.md` 2절과 `rules.md` BR416.2·BR417.1이다.
    - web-u4: 의사결정 그래프 점 안 글자 색(U37이 넘긴 항목, Q3 A).
    - web-u7: 시연 장면 5의 강조 대상(비중 표가 표로 보기 안으로 들어감).
    - app-shell: 히트맵 단계 색과 점 글자 색의 의미 색 토큰(두 토큰 파일).
- **책임**: 내보내기 결과 파일과 금액 값은 그대로.
- **구현 메모·제약**: 히트맵 단계 값은 FD이고 대비 3:1을 지킨다.

### U42 u42-screens-lists-settings — 목록과 설정 (ui, M)

- **설명**: 추적(US9.9), 플러그인(US9.10), 사람(US9.11), 조직 탐색(US9.12), 설정(US9.13)을 다듬는다.
- **경계**: web-u9, web-u6, web-u3(사람), web-u1, web-u2.
- **책임**: U19 마스터-디테일 구조 유지, 입력란 폭·저장 버튼 하나, 새 브리핑 설정 부분도 같은 규격(AC9.13.4).
- **구현 메모·제약**: AC9.13.4가 브리핑 설정 부분(U35·U36)을 확인하므로 U36 뒤에 온다(의존 문서). 입력란 폭 값은 FD다.

### U43 u43-space-status-glossary — 팀 상황 카드와 용어 풀이 (service, M, Should)

- **설명**: 대시보드 맨 아래 "팀 상황" 줄(스페이스마다 진행 중·완료·막힘 수와 가장 심각한 특이점 1개, US10.1), 지표 이름 옆 한 줄 풀이(US11.1), 사실 묶음의 용어 id(US11.2).
- **경계**: AnomalyDetector(팀 상황 수), BriefingScreens(SpaceStatusCards, 대시보드 자리), Glossary(`src/shared`), visual-kit(GlossaryPopover), FactPackBuilder(용어 id).
- **책임**: 같은 용어는 모든 화면에서 같은 풀이, 동점 특이점은 정해진 순서.
- **구현 메모·제약**: GlossaryPopover와 용어집 표는 지연 청크에서만 불러온다. 진입 금지 문자열에 용어집 표를 더할지 FD가 정한다(도메인 설계 검토 R-01). "막힘"의 정의는 FD다.

### U44 u44-org-briefing — 조직 브리핑 (service, S, Could — 가장 먼저 뺀다)

- **설명**: 대시보드 리드 문장 영역의 조직 브리핑 한 줄 요약과 카드 링크(US3.8).
- **경계**: FactPackBuilder·BriefingService(조직 범위 — 스페이스 묶음의 축약 모음), BriefingScreens(OrgBriefingLine, 대시보드 자리).
- **책임**: 검증·캐시·실패·샘플 규칙은 스페이스·인텐트와 같음. 빼면 리드 문장·조직 특이점 개수·팀별 브리핑 링크가 남음.
- **구현 메모·제약**: 축약 모양과 처음 만드는 진입점은 FD다(정밀 목업 검토 R-03).

### U45 u45-briefing-export-diff — 브리핑 내보내기와 차이 (service, M, Could)

- **설명**: 보고 내보내기(Markdown·PDF)에 브리핑을 근거 id·버린 수와 함께 넣고(US13.1), 같은 범위의 직전 브리핑과의 차이(새 안건·사라진 안건)를 보인다(US13.2).
- **경계**: web-u8(내보내기), BriefingService(직전 브리핑 보관·비교), BriefingScreens(차이 표시).
- **책임**: Markdown 내보내기에서 모델 응답의 문법을 글자로 이스케이프.
- **구현 메모·제약**: "같은 안건"의 판정 기준과 목업은 FD다(정밀 목업 검토 R-09).

### U46 u46-empty-states — 나머지 빈 상태 (ui, M, Could)

- **설명**: deferred-backlog의 "나머지 빈 상태 약 27곳"을 U28과 같은 `LazyEmptyState` 규격으로 옮긴다(US12.1).
- **경계**: empty-states(자리 표), 해당 화면 단위.
- **책임**: 긍정적인 비어 있음은 ✓ 톤, 지연 청크·진입 한도 유지, "쪽 범위 밖"은 바꾸지 않음.
- **구현 메모·제약**: 정확한 자리 목록은 FD가 그 행과 화면을 대조해 확정한다.

## Assumptions & Open Questions

- [assumption] 분해안 승인 뒤 의존을 만들다가 순환 둘을 찾아 고쳤다. (1) AC7.1.2가 특이점 계산을 확인하므로 U31이 U32 뒤에 오고, U32는 U31에 의존하지 않는다. U32의 deferred-backlog 읽기는 자기 크기 상한을 둔다. (2) AC9.13.4가 브리핑 설정 부분을 확인하므로 U42가 U36에 의존한다. 이 두 변경은 승인 때 다시 보인다.
- [assumption] 작업 단위 번호(U30~U46)와 새 서버·웹 폴더 번호(`u11-briefing`)는 다르다. 기존 관행(폴더 번호는 첫 인텐트의 단위 번호)과 같은 종류의 어긋남이다.
- [assumption] 모든 단위가 끝날 때마다 `npm run verify`를 돌리고 `main`에 커밋·푸시한다(team.md Way of Working). 걷는 뼈대 검증 명령은 두지 않는다.
