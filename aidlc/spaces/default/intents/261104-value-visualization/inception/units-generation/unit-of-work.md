# 작업 단위 — 시각화 개선 인텐트

> 입력: `inception/domain-design/components.md`(구성 요소 17, 엔티티 소유), `decisions.md`(ADR-001~007), `inception/requirements-analysis/requirements.md`(Must 요청 1~5, Should 6, Could 7~8), `inception/user-stories/stories.md`(US1.1~US8.4), team.md(작업 단위마다 `main`에 커밋 하나와 푸시, 뼈대 없음, 단위마다 `npm run verify`), 이 단계의 `units-generation-questions.md`(Q1~Q4 모두 A)와 계획 승인.
>
> 나눈 기준: **기능 조각마다 하나**(서버 + 화면 + 시험을 한 단위에, Q1 A). 번호는 지난 인텐트에 이어 **U9부터**(Q2 A). Must는 넷(Q3 A), Should·Could는 끝쪽에 하나씩(Q4 A). 만드는 순서는 정하지 않는다 — 다음 단계(전달 계획)가 정한다.

## 배포 모델

모든 단위는 지금처럼 **npm 패키지 하나, Node 프로세스 하나**(모듈형 모놀리스, `127.0.0.1`)에 들어간다. 단위는 따로 배포되지 않고, 각 단위가 끝날 때 `main`에 커밋 하나로 들어가 같은 `npm start`로 뜬다(team.md Deployment). 그래서 아래 "배포 방식"은 모두 **embedded**(같은 프로세스 안)다.

## 단위 목록

| Unit ID | Directory | 이름 | Kind | 우선순위 | 크기 | 배포 방식 |
|---|---|---|---|---|---|---|
| U9 | u9-traceability | 요구사항 추적 | service | Must | XL | embedded |
| U10 | u10-visual-kit | 공통 시각 부품 | library | Must | M | embedded |
| U11 | u11-intent-detail | 인텐트 상세 재구성 | ui | Must | L | embedded |
| U12 | u12-dashboard-hero | 대시보드 히어로 | service | Must | L | embedded |
| U13 | u13-cost-report-charts | 비용·보고 차트 | service | Should | M | embedded |
| U14 | u14-polish-fixes | 화면 다듬기·동작 수정 | ui | Could | M | embedded |

- **Kind**: `service` = 서버 계산·API를 새로 갖는 단위(화면도 함께), `ui` = 화면만 바꾸는 단위, `library` = 실행 경로 없이 다른 단위가 가져다 쓰는 코드.
- **코드 폴더와의 관계**: 새 코드 폴더는 `src/server/u9-traceability/`, `src/web/u9-traceability/` 하나뿐이다(지난 인텐트의 단위 폴더 규칙, C13 `u*/register.ts`). U10~U14는 기존 폴더(`src/web/app-shell/`, `src/shared/`, `src/server|web/u3~u8-*/`)를 고친다. 기록의 단위 번호 U10~U14는 코드 폴더 이름이 아니다.

## U9 요구사항 추적 (`u9-traceability`, service, Must, XL)

- **설명**: 인텐트마다 요구사항 → 스토리 → 구성 요소·작업 단위 → 인수 기준·업무 규칙 → 파일 → 판정 사슬을 만들고, 게이지·트리·목록으로 보인다(FR1, US1.1~US1.5).
- **구성 요소**: RecordReader(새 `readIntentTrace`), TraceIndex(새), TraceScreens(새), DemoData(샘플 추적 기록), SnapshotStore·DirectoryQuery(읽기만).
- **책임**:
  - RecordReader에 단계별 `traceability.json`과 Target Verification Matrix 해석을 더한다(크기 한도 1MB·2MB·인텐트당 200개, 안전 fs, ReadIssue).
  - TraceIndex: 사슬·고리 상태·게이지·목록 요약, 스냅샷마다 캐시, 처음 필요할 때 읽기(ADR-004), 추적 API.
  - TraceScreens: 인텐트 상세 `intent.detail.trace`·`intent.detail.traceSummary` 자리 채움, 메뉴 "추적" 라우트와 목록(50줄 쪽 나누기).
  - 샘플 인텐트에 지어낸 추적 기록과 판정 표(이어진 사슬 + 끊긴 사슬), 저장소 검사 시험(실제 이름 없음).
  - 이 인텐트가 끝날 때 `deferred-backlog.md`의 "요구사항 구현 추적 트리"를 처리됨으로 표시(AC1.5.3).
- **경계**: 기록 형식 해석은 RecordReader 안에만. TraceIndex는 U3·U4·U8을 가져오지 않는다(DirectoryQuery 문만). 새 서버·화면 폴더는 ESLint 단위 경계와 Vitest 목록에 더한다.
- **구현 메모·제약**: NFR1(추적 탭 1초, 펼치기 100ms, 목록 2초/300ms, 메모리 60MB), NFR2(한도, 글자로만 그림), NFR6(파일·줄 단위로만 빠짐). 목록 첫 요청 성능(파일 약 2만 개)은 NFR 설계에서 측정과 함께 정한다(ADR-004). 추적 탭은 U11의 탭 틀 안에 들어간다.

## U10 공통 시각 부품 (`u10-visual-kit`, library, Must, M)

- **설명**: 다른 단위가 같이 쓰는 공통 의미 색·시각 부품·날짜 형식, 시간 규칙 추가, 새 숫자 자리 id를 먼저 둔다(FR3.5, US3.2, NFR11).
- **구성 요소**: VisualKit(새, 앱 틀 안), TimeRules(더함), DashboardScreens의 숫자 자리 표(`SLOT_OWNERS`에 id 셋).
- **책임**:
  - 공통 색 정의(페이즈, 상태·판정, 의사결정 종류, 한 줄 값, 모델·에이전트, 중립 — design-system-mapping.md 2절)와 라이트·다크 대비 시험.
  - 숫자 카드, 스파크라인, 반원 게이지, 상태 배지, 종류 배지 부품(시안 interaction-spec의 ARIA·키보드 규칙).
  - 앱 언어 기준 날짜·시간 형식 함수(절대·상대).
  - TimeRules: 사람 대기 구간 합치기, 주·요일·시 경계 자르기(서머타임 규칙). 기존 함수 결과는 그대로.
  - 숫자 자리 id `dashboard.hero`, `intent.detail.trace`, `intent.detail.traceSummary`를 U3 표에 더함(채우는 단위는 U12·U9).
- **경계**: VisualKit은 앱 틀의 언어·테마·문구만 읽고 라우터·등록은 가져오지 않는다(ESLint 규칙 하나 더함). 데이터를 부르지 않는다. 이 단위만으로는 새 화면이 보이지 않는다 — 부품 시험과 대비 시험으로 확인한다.
- **구현 메모·제약**: TimeRules는 95% 경로 기준 대상. 아바타·스켈레톤은 U10이 이름·props와 기본 구현(이름 글자, Cloudscape spinner)을 두고, Could(U14)가 같은 props로 구현을 바꾼다(contract-summary.md C25). 모델·에이전트 색 범위도 **U10이 정의**한다(색 정의 전체가 한 곳에 있어야 하고 U13 도넛이 쓴다). U14는 그 색을 지난 화면에 적용할 뿐이다.
- **시험 설정**: `vitest.config.ts`의 단위 범위 인식 정규식(`/^tests\/(u\d-[a-z-]+)/`)은 숫자 한 자리만 받으므로 `u\d+`로 넓히고, `tests/u9-…`~`tests/u14-…` 폴더와 `include` 항목, `PATH_TARGETS` 소유자(새 단위가 고치는 `u4`·`u5`·`u8` 경로의 주인)를 이 단위에서 정리한다. 나머지 단위는 자기 시험 폴더만 더한다.

## U11 인텐트 상세 재구성 (`u11-intent-detail`, ui, Must, L)

- **설명**: 인텐트 상세를 탭 다섯으로 나누고, 단계 타임라인을 간트로, 의사결정 그래프에 확대·묶음·미니맵·단계 경계선을 더하고, 피드 기본값을 "사람 결정만"으로 바꾼다(FR3·FR4·FR5, US3.1·US4.1·US4.2·US5.1~US5.3).
- **구성 요소**: IntentDetailScreens(U4 화면), DemoGuide(U7 장면 3·4·6 경로), DemoData(장면 3 대표 인텐트 조건).
- **책임**:
  - 탭 틀(`?tab=`, 모르는 값 → 요약), 요약 탭(머리·핵심 숫자·추적 요약 자리), 추적 탭 자리(채우는 단위가 없으면 숨김).
  - 수평 간트(페이즈 색, 대기 빗금, 진행 중, 단위 줄 접힘, 포커스 툴팁, 표로 보기).
  - 그래프: 고정 좌표 폭 1000에서 묶음(8 이하, 24 미만 합침), 미니맵 브러시, 버튼·단축키, 단계 경계선, `?focus=first-A`, Tab 정지 하나.
  - 피드 기본 "사람 결정만", 시연 장면 3·4·6 경로와 장면 1~8 끝-끝 확인.
- **경계**: 서버 API는 바꾸지 않는다(ADR-007). 다른 단위가 채우는 숫자 칸 값은 그대로(FR5.4). `data-testid` u4-graph-point·u4-timeline·u4-outputs 유지.
- **구현 메모·제약**: 기존 U4 그래프 키보드·위치 시험 기대값은 team.md 규칙대로 이유를 남기고 값만 고친다. 점 2,000개 다시 그리기 100ms(NFR1).

## U12 대시보드 히어로 (`u12-dashboard-hero`, service, Must, L)

- **설명**: 대시보드 위쪽에 큰 숫자 넷(사람 차례, 비용, 사람 결정 추적률, 자동화율)과 8주 스파크라인, 온보딩 안내를 둔다(FR2, US2.1~US2.3).
- **구성 요소**: ValueMetrics(U8 서버에 더함), ReportsScreens(U8 화면, `dashboard.hero` 채움), DashboardScreens(U3 대시보드 배치·온보딩), DecisionIndex·CostLedger(ValueMetrics가 쓰는 문 열기).
- **책임**:
  - 히어로 지표 넷과 주별 점 8개, 분모 0 처리, 이번 주 표시(고정 입력 AC2.1.2·AC2.1.3·AC2.1.7 시험).
  - DecisionIndex가 범위 전체 단계 실행·사건을, CostLedger가 주별 비용 합을 ValueMetrics에 내놓음(기존 숫자 뜻 그대로).
  - 히어로 카드 넷 + [표로 보기], 온보딩 안내 카드(조건·닫기), 기존 카드·표는 히어로 아래로.
- **경계**: 대시보드(U3)는 U8을 가져오지 않는다 — 숫자 자리로 받는다(ADR-002). 새 숫자는 새 응답 필드·새 경로로 더한다(NFR7).
- **구현 메모·제약**: 인텐트 2,000개에서 히어로 응답 캐시 없음 1초·있음 200ms(NFR1).

## U13 비용·보고 차트 (`u13-cost-report-charts`, service, Should, M)

- **설명**: 비용 화면에 모델·에이전트 도넛과 날짜별 비용 선, 보고 요약에 전주 대비 증감과 8주 추이, 활동 히트맵을 더한다(FR6, US6.1~US6.4).
- **구성 요소**: CostLedger(날짜별 비용 점), CostScreens(도넛·선), ValueMetrics(증감·히트맵), ReportsScreens(보고 화면).
- **책임**: 날짜별 비용 응답, Cloudscape PieChart·LineChart를 따로 불러오는 화면 조각, 증감(직전 0 → "새로 생김"), 7×24 히트맵(사람 활동만 거르기, 표로 보기), 빈 상태 문구.
- **경계**: 같은 값의 기존 표는 그대로(`u5-share-model` 유지, 시연 장면 5). 진입 묶음 +30KB 한도 안(NFR10).
- **구현 메모·제약**: 차트 부품을 처음 들이므로 다크 모드·axe·묶음 크기를 새로 확인한다.

## U14 화면 다듬기·동작 수정 (`u14-polish-fixes`, ui, Could, M)

- **설명**: KPI 카드 규격 통일, 모델·에이전트 색 넓히기, 아바타, 스켈레톤, 상단 표시줄 설정 메뉴, 라우트별 제목·파비콘, 사이드바 제목, 목록 이름 이동·필터 접힘, 완료 진행률·날짜 형식, 종류 배지, 첫 화면 콘솔 오류(FR7·FR8, US7.1~US7.4·US8.1~US8.4).
- **구성 요소**: AppShell, HttpBoundary(파비콘), VisualKit(U10이 선언한 아바타·스켈레톤의 구현을 채움, contract-summary.md C25), DashboardScreens, IntentDetailScreens, CostScreens(지난 화면 색).
- **책임**: 위 항목 각각. 종류 배지는 U11 피드와 지난 화면에, 완료 진행률은 목록과 상세 머리에.
- **경계**: 기존 숫자 뜻은 그대로. CSP·바인딩은 바꾸지 않는다(파비콘은 같은 출처 정적 파일).
- **구현 메모·제약**: 첫 화면 콘솔 오류는 실제 브라우저에서 원인을 확인한 뒤 고친다(requirements 5절 가정).

## Assumptions & Open Questions

- [assumption] U10은 `library`라 혼자서는 새 화면이 없다. 부품 시험·대비 시험·시간 규칙 시험으로 완료를 판정한다(시험 없는 단위는 완료가 아님 — team.md).
- 모델·에이전트 색의 주인은 U10이다(정의). U14의 FR7.2 몫은 지난 비용·거버넌스 화면이 그 색을 쓰게 바꾸는 일이다. U14는 U12·U13을 필요로 한다(카드 규격·색을 새 히어로·비용 화면에도 맞춤). U13을 하지 않으면 전달 계획에서 그 의존을 지운다.
- 시연 장면 1~8 끝-끝 시험은 `npm run verify`에 들어 있어 어느 단위든 매번 돈다. 장면 대상 화면을 바꾸는 U12(장면 1 대시보드), U13(장면 5 비용), U14(대시보드·상단 표시줄)는 자기 기능 설계에서 그 장면의 선택자 유지를 확인 항목에 넣는다.
