# 설계 결정 기록 — 시각화 개선 인텐트

> 입력: `components.md`(이 단계), `domain-design-questions.md`(Q1~Q5 모두 A), `inception/requirements-analysis/requirements.md`, `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`(모듈형 모놀리스, C11~C14, 단위 의존은 앞 단위로만), `inception/refined-mockups/`.
>
> 모든 결정은 지난 인텐트의 보안 구조(읽기 전용, `127.0.0.1`, 엄격한 CSP, 기록 해석은 record-reader만)를 바꾸지 않는다. 결정마다 보안 영향을 따로 적는다(Inception 규칙).

## ADR-001: 추적은 새 구성 요소 둘(TraceIndex, TraceScreens)로 둔다

- **Context** — FR1(Must)은 인텐트마다 단계별 기록을 이어 사슬을 만들고 게이지를 계산한다. 이 계산은 기록 형식과 단계 목록이 바뀔 때 바뀌고, 감사 기록을 다루는 U4와 바뀌는 이유가 다르다. 메모리 예산(인텐트 2,000개에서 60MB, NFR1)과 읽는 때도 따로 정해야 한다.
- **Decision** — 서버에 TraceIndex(사슬·게이지·목록 요약, 스냅샷마다 캐시 슬롯 하나), 화면에 TraceScreens(추적 탭, 요약 줄, 메뉴 "추적")를 새로 둔다. 둘 다 기존 단위들 뒤에 붙어 U3 문(DirectoryQuery)과 RecordReader만 쓴다(Q1 A).
- **Consequences** — 좋은 점: 추적 형식이 바뀌어도 의사결정 화면 시험에 영향이 없다. 자기 메모리·성능 시험을 따로 둔다. 나쁜 점: 작업 단위·ESLint 경계·Vitest 목록이 하나씩 늘어난다(Units Generation에서 정함).
- **Alternatives Rejected** — U4 안에 넣기(Q1 B): U4가 감사 기록 해석·판단에 단계 산출물 판단까지 지게 되고 캐시·시험 범위가 커진다. U8 안에 넣기: U8은 기간 집계 단위라 인텐트 하나의 사슬·트리와 바뀌는 이유가 다르고, U8이 이미 넓어진다(ADR-002).
- **덧붙임(리뷰 R-01)** — TraceIndex는 인텐트 기록 위치와 단계 진행 기록을 다른 서버 단위처럼 SnapshotStore에서 얻고, DirectoryQuery에서는 조직·프로젝트·팀 이름만 얻는다. 둘 다 바꾸지 않는다.
- **보안** — 새 서버 경로는 읽기만 한다. 기록 해석은 RecordReader에 남는다(ADR-004). 응답의 기록 글자는 화면에서 글자로만 그린다(NFR2).

## ADR-002: 히어로·증감·히트맵 계산은 U8의 ValueMetrics에 두고, 대시보드는 숫자 자리로 받는다

- **Context** — 히어로 숫자 넷(FR2.1)은 U3(사람 매핑)·U4(단계 실행·사건)·U5(비용)의 값을 주 단위로 묶는다. 대시보드 화면은 U3에 있고, 앞 단위는 뒤 단위를 가져올 수 없다(ESLint). 보고의 전주 대비·히트맵(FR6.3·FR6.4)도 같은 기간 묶음 계산이다.
- **Decision** — 계산은 기존 U8 서버에 ValueMetrics로 더한다. 화면은 U8(ReportsScreens)이 대시보드의 새 숫자 자리 `dashboard.hero`를 채운다(C13, Q2 A).
- **Consequences** — 좋은 점: 주 묶음·기간 경과 계산이 한 곳이라 히어로와 보고 숫자의 뜻이 같다. 앱 틀·U3를 거의 고치지 않는다. 나쁜 점: U8의 책임이 넓어진다. U8이 빠진 빌드에서는 히어로가 보이지 않는다(채우지 않은 자리는 그리지 않음 — 기존 규칙).
- **Alternatives Rejected** — 새 "가치 지표" 구성 요소(Q2 B): U8과 같은 의존·같은 주 묶음을 두 번 갖게 되어 숫자 뜻이 갈라질 위험이 있다.
- **보안** — 새 경로는 읽기와 집계만 한다. 사람 이름은 기존 U3 규칙대로 보인다.

## ADR-003: 공통 색과 시각 부품은 앱 틀 안 VisualKit에 둔다

- **Context** — FR3.5(Must)와 NFR11은 페이즈·상태·판정·종류 색을 한 곳에 두고 라이트·다크 두 벌과 명암비를 지키라고 한다. 다섯 화면 구성 요소가 숫자 카드·스파크라인·게이지·배지·날짜 형식을 같이 쓴다. 역공학에서 색이 47곳에 흩어져 있었다.
- **Decision** — `VisualKit`을 앱 틀(app-shell) 안 묶음으로 둔다. 색은 Cloudscape 토큰으로만 고르고(design-system-mapping.md 2절), 부품은 데이터를 부르지 않는다(Q3 A).
- **Consequences** — 좋은 점: 새 ESLint 경계가 필요 없다. 대비 시험 하나가 모든 색을 지킨다. 나쁜 점: 앱 틀이 커진다. VisualKit은 앱 틀의 다른 부분(라우터·등록)을 가져오지 않는다는 규칙을 코드 생성 때 ESLint로 지킨다.
- **Alternatives Rejected** — 새 공유 폴더 `src/web/shared-ui`(Q3 B): 경계·시험 목록만 늘고 얻는 분리가 거의 없다.
- **보안** — 영향 없음(화면 그리기만, CSP 안에서 동작).

## ADR-004: 추적 기록은 RecordReader의 "인텐트 하나 읽기" 함수로, 처음 필요할 때 읽는다

- **Context** — NFR1은 추적 기록을 앱 시작 때 읽지 말고 처음 필요할 때 읽으라고 한다(시작 3초). NFR11·C14는 기록 해석을 RecordReader 한 곳에 두라고 한다. 지금 RecordReader는 다시 읽기 때만 불린다.
- **Decision** — RecordReader가 `readIntentTrace(intentLocation)`를 내놓는다. TraceIndex가 인텐트 상세 추적 탭이나 목록 요약을 처음 만들 때 그 인텐트만 부르고, 결과는 그 스냅샷이 바뀔 때까지 캐시한다(Q4 A). 목록 요약은 첫 목록 요청 때 인텐트별로 만들고 사슬 전체는 들고 있지 않는다.
- **Consequences** — 좋은 점: 시작 시간과 기본 메모리가 그대로다. 해석은 여전히 한 곳이다. 나쁜 점: 첫 추적 요청이 느릴 수 있다(목록 첫 요청 2초 목표, NFR1 — NFR 설계에서 미리 만들지 정함, requirements 7절). 다시 읽기 중 스냅샷이 바뀌면 기존 "스냅샷 id 다시 확인" 규칙으로 버린다.
  목록 요약을 처음 만들 때 인텐트 2,000개면 파일 약 2만 개를 읽는다. 지금 읽기 규칙(출처마다 동시 2개·10초, `record-reader/limit.ts`)으로 목록 첫 응답 2초를 지킬 수 있는지는 근거가 아직 없다. 미리 만들지·동시 수·한도는 NFR 설계에서 측정과 함께 정한다(requirements 7절).
- **Alternatives Rejected** — 다시 읽기 때 모두 읽기(Q4 B): 시작 3초를 지키기 어렵고 인텐트 2,000개의 사슬을 늘 메모리에 둔다. 다시 읽기 직후 뒤에서 미리 만들기: 시작 시간은 지키지만 쓰지 않을 사슬까지 만들고 메모리를 늘 쓴다. NFR 설계에서 목록 요약에 한해 다시 검토할 수 있다.
- **보안** — 새 읽기도 기존 안전 fs(출처 루트 밖 실제 경로 거부, 읽기 전용)를 쓰고 크기 한도(파일 1MB·2MB, 인텐트당 200개)를 둔다. 읽을 경로는 인텐트 기록 폴더 안의 정해진 단계 폴더로만 한정한다(요청에서 경로를 받지 않음).

## ADR-005: 인텐트 상세 추적 탭은 숫자 자리(C13)로 끼운다

- **Context** — 인텐트 상세는 U4 화면(IntentDetailScreens)이고, 추적은 뒤 단위(TraceScreens)다. 앞 단위는 뒤 단위를 가져올 수 없다.
- **Decision** — U4가 탭 다섯의 틀을 갖고, 추적 탭 몸통과 요약 탭의 추적 요약 줄을 숫자 자리 `intent.detail.trace`·`intent.detail.traceSummary`로 둔다. TraceScreens가 C13 등록으로 채운다. 채우는 단위가 없으면 추적 탭을 숨긴다(Q5 A).
- **Consequences** — 좋은 점: 기존 확장점만 쓴다. U4는 추적을 몰라도 된다. 나쁜 점: "탭 하나가 통째로 자리"인 첫 사례라, 자리 부품이 탭 안에서 불러오기·오류 상태를 스스로 그려야 한다(기존 자리 규칙과 같음).
- **Alternatives Rejected** — 앱 틀에 "상세 탭" 확장점(Q5 B): 탭 하나를 위해 C13 확장점을 새로 만드는 것은 지나치다. 추적 탭을 별도 라우트(`/intents/<key>/trace`)로: 탭 다섯이 한 화면이라는 시안·주소 규칙(`?tab=`)과 맞지 않는다.
- **덧붙임(리뷰 R-02)** — 숫자 자리 표는 U3의 `SLOT_OWNERS`(닫힌 타입 표)다. 새 자리 id 셋(`dashboard.hero`, `intent.detail.trace`, `intent.detail.traceSummary`)을 그 표에 더하는 것은 U3 변경이고, 이름은 기존 `dashboard.*`·`intent.detail.*` 규칙을 따른다. U4는 지금처럼 U3 자리 도우미로 자리를 그린다.
- **보안** — 영향 없음.

## ADR-006: 사람 대기 합치기와 기간·칸 경계 자르기는 TimeRules(C12)에 둔다

- **Context** — 히어로 "사람 차례"는 승인 대기와 질문 답 대기를 겹침 없이 합치고, 주 경계로 잘라야 한다(FR2.1). 히트맵은 요일·시 칸으로 자른다(FR6.4). 간트도 같은 대기 구간을 그린다. 지난 인텐트는 경과·대기 숫자를 서버와 화면이 같은 C12 함수로 계산해 뜻을 맞췄다.
- **Decision** — 새 구간 계산(합치기, 주·요일·시 경계 자르기, 서머타임 규칙)을 `shared/time-rules`에 순수 함수로 더한다. ValueMetrics와 IntentDetailScreens가 같은 함수를 쓴다.
- **Consequences** — 좋은 점: 히어로·보고·간트의 대기 숫자 뜻이 같다. 95% 경로 기준 안에서 시험된다. 나쁜 점: TimeRules가 커진다. 기존 함수 결과는 바꾸지 않아야 하므로 기존 시험을 그대로 돌린다(NFR7).
- **Alternatives Rejected** — U8 안에서 따로 계산: 간트와 히어로의 대기 시간이 다른 규칙으로 계산될 위험이 있다.
- **보안** — 영향 없음(순수 계산).

## ADR-007: 그래프 확대·묶음은 화면(IntentDetailScreens)에서 계산한다

- **Context** — FR4는 확대·이동·묶음을 요구하고, NFR1은 점 2,000개에서 다시 그리기 100ms 이하를 요구한다. 점 데이터는 이미 인텐트 상세가 받는 사건 응답에 있다.
- **Decision** — 묶음(8 이하, 24 미만 합침)과 확대 범위 계산은 화면 안에서 고정 좌표 폭 1000 기준으로 한다(mockups.md 2.3, design-system-mapping.md 3절). 서버 API는 바꾸지 않는다.
- **Consequences** — 좋은 점: 확대할 때마다 서버를 부르지 않아 100ms를 지키기 쉽고, 기존 API 뜻이 그대로다. 시연 패널이 열려도 묶음이 같다. 나쁜 점: 묶음 계산 시험이 화면 단위 시험에 들어간다(순수 함수로 떼어 시험).
- **Alternatives Rejected** — 서버가 축척별 묶음을 계산: 확대마다 요청이 생기고 새 API가 필요하다.
- **보안** — 영향 없음.
