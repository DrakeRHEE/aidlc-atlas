# 구성 요소 목록 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR12·NFR11 경계 제약), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md`·`interaction-spec.md`, codekb `architecture.md`·`component-inventory.md`(2026-11-09, 커밋 4311326 — 기존 구성 요소 이름은 이 목록을 따른다), `inception/practices-discovery/team-practices.md`, 이 단계의 `domain-design-questions.md`(Q1~Q3 전부 A), 검토 review-01(R-01~R-07 반영).
>
> brownfield: 기존 앱은 모듈형 모놀리스(ESLint 강제 경계 — 서버 단위는 앞 번호만, 기록 해석은 record-reader만, 쓰기 fs는 app-settings·source-registry만, 화면은 서버 코드 금지, web-u4·u9는 다른 단위 화면 가져오기 금지). **새 구성 요소는 3개**(ValueMetricsEngine, BaselineStore, ValueInsightsScreens)이고, 델타 칩·빈 상태·형식 함수는 visual-kit의 변경으로 흡수한다(검토 R-01 — 독립/포함 이중 선언 해소). 나머지 요구는 기존 구성 요소의 변경이다. 배포 묶음·작업 단위 번호는 Units Generation이 정한다.
>
> **화면 간 전달 방식(검토 R-03)**: web-u4·web-u3에는 직접 가져오기 대신 **자리 등록**(C13/C26 선례 — U8 HeroSlot이 대시보드 자리에 등록하는 방식)을 쓴다. ValueInsightsScreens가 app-shell 등록 체계로 자리에 부품을 등록하고, 자리 주인(web-u3 대시보드, web-u4 요약 탭)은 새 단위를 모른다. web-u2 설정 화면만 금지 규칙이 없는 방향(화면→화면)의 직접 배치다.

## 기계가 읽는 목록

```yaml
components:
  - name: ValueMetricsEngine
    summary: 가치 파생 지표(지렛대·절감 추정·리드 문장 조각·거버넌스 보증 4값)를 한 곳에서 집계하는 서버 계산부 (Q1 A)
    behaviour: >
      기존 단위의 문(door)에서 받은 값과 스냅샷 값만 재조합한다 — 새 수집·새 기록 해석 없음(FR1.4),
      요청 때 파일을 읽지 않는다. U8 value-metrics 선례를 따른다: 순수 계산 함수 + 캐시 슬롯 +
      no-store 응답. 캐시 키는 snapshotId 하나가 아니라 U6 선례(snapshotId|updatedAt|모드)대로
      "snapshotId | 현재 모드 기준선의 updatedAt | 데이터 모드"다(검토 R-04) — 기준선 저장이나
      모드 전환 시 절감 추정이 새로 계산된다. 여러 문을 읽는 동안의 일관성은 U8과 같은
      "id 확인 -> await -> id 재확인 -> 동기 계산, 5회 실패 시 409 READ_IN_PROGRESS" 규칙을 쓴다.
      과장 방지 분기(FR3.2a)와 분모 0 견고성(NFR6)은 계산부가 조각 생략·안내 코드로 떨어뜨리고,
      화면은 그 코드를 문구로 바꿀 뿐 판단하지 않는다. 통화 불일치(기준선 통화 != USD)는 환산하지
      않고 불일치 코드를 준다(FR2.1a). U8의 기존 핵심 지표(결정 추적률·사람 차례 %)는 U8 문에
      노출되는 계산 함수를 재사용한다 — 기존 응답 모양·값 불변(NFR7, 검토 R-05로 확정).
      FR11(Could) 구현 시 시험 수·커버리지는 record-reader가 읽기 때 스냅샷에 실어 둔 값만 쓴다
      (검토 R-02 — 소비 경로는 스냅샷 경유로 확정, record-reader 모듈 의존 없음).
      정확한 수식(지렛대·절감·보증 (2)(3))은 Functional Design이 못 박는다.
    responsibilities:
      - 지렛대 값(전체 경과 대 사람 차례)과 결과물 규모 묶음(완료 인텐트·완료 단위·상위/하위 FR·NFR Met) — 조직 범위와 인텐트 범위 둘 다 (FR1)
      - 절감 추정(기준선 x 규모 - 사람 시간류, 수식은 FD)과 계산 근거 항목 (FR2.2)
      - 리드 문장 조각(인원·완료·개입률·비용·추적) + 성립 여부 플래그 (FR3)
      - 거버넌스 보증 4값 — (1) 결정 추적률(U8 문의 기존 계산 재사용), (2) 실명 승인자 비율·(3) 지적 처리율(U4 데이터 새 집계), (4) 사슬 연결률(U9) (FR4)
      - FR11(Could) 구현 시 스냅샷의 시험 수·커버리지 값을 규모에 덧붙임 — 값 없음이면 그 조각만 생략
    depends_on:
      - component: server-u3-hierarchy-people
        interaction: 활동 인원 수·완료 인텐트 수 (C11 DirectoryQuery)
        style: sync
      - component: server-u4-decisions-time
        interaction: GATE_APPROVED 승인자·finding dispositions 집계, 사람 차례·전체 경과 시간
        style: sync
      - component: server-u5-cost
        interaction: 기간 비용 합 (센트 정수)
        style: sync
      - component: server-u8-reports-analytics
        interaction: 기존 핵심 지표 계산 함수(문 노출 — 검토 R-05) 재사용, 의미·계산 불변(NFR7)
        style: sync
      - component: server-u9-traceability
        interaction: 추적 사슬 연결률, FR·NFR Met 수
        style: sync
      - component: BaselineStore
        interaction: 절감 추정의 기준선 값·updatedAt(캐시 키 성분) 읽기
        style: sync
    dependents:
      - component: ValueInsightsScreens
        interaction: 파생 지표 API 호출
      - component: web-u8-reports-analytics
        interaction: 히어로 지렛대 값·델타 값 API 호출 (검토 R-01 대칭 복구)
    external_dependencies: []
    entities: []

  - name: BaselineStore
    summary: 조직 기준선(시간당 단가+통화, 상위 FR당 소요 시간)의 저장과 검증 (Q3 A)
    behaviour: >
      app-settings의 구역 파일 패턴을 그대로 쓴다: 새 구역 baseline(실제)·baseline-demo(샘플),
      원자 쓰기·구역 직렬화·깨진 파일 이름 바꾸기는 app-settings가 이미 제공한다.
      양수 숫자만 받고 통화는 목록(USD·KRW)에서만 받는다(FR2.1a) — 검증은 저장 전에 서버가 한다.
      출처 폴더에는 절대 쓰지 않는다(NFR5). 샘플 구역에는 지어낸 기본값이 미리 있다(FR12.2).
      저장 성공 시 updatedAt을 올려 ValueMetricsEngine의 캐시 키가 갈리게 한다(검토 R-04).
    responsibilities:
      - Baseline 엔티티의 유일한 소유자 — 읽기·검증·저장 API
      - 실제/샘플 구역 분리 (U6 catalog·catalog-demo 선례)
    depends_on:
      - component: app-settings
        interaction: 구역 파일 원자 쓰기·직렬화 (새 구역 2개 등록)
        style: sync
    dependents:
      - component: ValueMetricsEngine
        interaction: 절감 추정의 기준선 값·updatedAt 읽기
      - component: ValueInsightsScreens
        interaction: 기준선 저장·조회 API
    external_dependencies: []
    entities:
      - name: Baseline
        identifier: mode
        attributes: [mode, hourlyRate, currency, hoursPerTopFr, updatedAt]
        references: []

  - name: ValueInsightsScreens
    summary: 리드 문장·거버넌스 보증 카드·절감 카드·기준선 입력 칸·지렛대 줄의 화면 부품 소유 (Q2 A)
    behaviour: >
      부품은 이 구성 요소가 소유하고, 전달은 자리 등록이 기본이다(검토 R-03): 대시보드의 리드
      문장·보증 카드·절감 카드는 web-u3가 제공하는 자리에, 인텐트 상세 요약 탭의 지렛대 줄은
      web-u4의 기존 숫자 자리 체계(C26 — u4 자리 11개 선례)에 app-shell 등록으로 끼운다 —
      자리 주인은 이 단위를 가져오지 않는다(web-u4의 "다른 단위 화면 가져오기 금지" 경계 유지).
      web-u2 설정 화면의 기준선 칸만 직접 배치다(금지 규칙 없는 방향, U15가 web-u2를 넓힌 선례).
      목업의 상태(미입력 안내·추정·통화 불일치·0 이하 FD·로딩·저장 실패)를 그대로 구현하고,
      ko·en 문구는 자기 messages에 둔다(NFR8). 델타 칩·빈 상태·형식 함수는 visual-kit의
      공용 부품을 가져다 쓴다.
    responsibilities:
      - LeadSentence(리드 문장), GovernanceAssuranceCard(보증 카드), SavingsCard(절감 카드), BaselineSettingsSection(기준선 입력), LeverageLine(요약 탭 지렛대 줄) 부품
      - 대시보드·요약 탭 자리에의 등록(C13/C26 방식)과 파생 지표 API의 화면 쪽 요청 훅
    depends_on:
      - component: ValueMetricsEngine
        interaction: 파생 지표 API 호출 (api-client 경유)
        style: sync
      - component: BaselineStore
        interaction: 기준선 저장·조회 API (api-client 경유)
        style: sync
      - component: visual-kit
        interaction: DeltaChip·MetricCard·빈 상태 규격·형식 함수 재사용 (C25)
        style: sync
    dependents:
      - component: web-u2-ingestion
        interaction: 설정 화면에 BaselineSettingsSection 직접 배치
    external_dependencies: []
    entities: []

  - name: server-u3-hierarchy-people
    summary: 기존 — 계층·사람·C11 DirectoryQuery (codekb 참조)
    behaviour: >
      변경 없음 — ValueMetricsEngine이 문을 통해 읽기만 한다.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: ValueMetricsEngine
        interaction: 인원·완료 인텐트 수 읽기
    external_dependencies: []
    entities: []

  - name: server-u4-decisions-time
    summary: 기존 — 단계 실행·의사결정 색인 (codekb 참조)
    behaviour: >
      서버 변경 없음(ValueMetricsEngine이 색인 값을 읽기만). 화면(web-u4)의 피드 접기·그래프
      라벨은 "기존 구성 요소 변경" 표 참조.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: ValueMetricsEngine
        interaction: 승인자·dispositions·시간 값 읽기
    external_dependencies: []
    entities: []

  - name: server-u5-cost
    summary: 기존 — 비용 장부 (codekb 참조)
    behaviour: >
      변경 없음 — 읽기만.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: ValueMetricsEngine
        interaction: 기간 비용 합 읽기
    external_dependencies: []
    entities: []

  - name: server-u8-reports-analytics
    summary: 기존 — 보고·분석·핵심 지표 (codekb 참조)
    behaviour: >
      변경: 기존 핵심 지표 계산 함수(결정 추적률·사람 차례 %)를 단위 문(index.ts)에 노출한다
      (검토 R-05로 확정 — 재호출이 아니라 문 노출). 기존 라우트·응답 모양·값은 불변(NFR7).
    responsibilities:
      - 기존 책임 + 핵심 지표 계산의 문 노출
    depends_on: []
    dependents:
      - component: ValueMetricsEngine
        interaction: 기존 핵심 지표 계산 함수 재사용
    external_dependencies: []
    entities: []

  - name: server-u9-traceability
    summary: 기존 — 추적 사슬·TraceIndex (codekb 참조)
    behaviour: >
      trace-state.ts에 "도입 전" 판정 확장(FR6.2 — 규칙은 FD, R-11 정의 선행). 기존 not-yet
      판정과 같은 원칙의 순수 함수 확장이며 기존 분류의 표시(FR6.4 불변식)는 바뀌지 않는다.
    responsibilities:
      - 기존 책임 + 도입 전 판정 확장
    depends_on: []
    dependents:
      - component: ValueMetricsEngine
        interaction: 사슬 연결률·FR/NFR Met 수 읽기
    external_dependencies: []
    entities: []

  - name: record-reader
    summary: 기존 — 기록 해석의 유일한 곳 (codekb 참조)
    behaviour: >
      FR11(Could) 구현 시에만 변경: test-results.md의 시험 수·커버리지 보수적 파서를 더하고
      결과를 읽기 때 스냅샷에 싣는다(검토 R-02 — U9의 요청 때 읽기가 아니라 스냅샷 경유로 확정:
      ValueMetricsEngine은 "요청 때 파일 안 읽음" 원칙을 지키고 ESLint 허용 목록 변경이 없다).
      실패는 값 없음으로 떨어진다(NFR6).
    responsibilities:
      - 기존 책임 + (Could) test-results.md 보수적 파싱과 스냅샷 적재
    depends_on: []
    dependents: []
    external_dependencies: []
    entities: []

  - name: app-settings
    summary: 기존 — 앱 데이터 폴더 구역 파일 (codekb 참조)
    behaviour: >
      구역 소유자 표에 baseline·baseline-demo 두 구역 추가(소유: BaselineStore). 쓰기 경로·
      원자성·토큰 차단은 기존 그대로.
    responsibilities:
      - 기존 책임 + 새 구역 2개 등록
    depends_on: []
    dependents:
      - component: BaselineStore
        interaction: 구역 파일 읽기·쓰기
    external_dependencies: []
    entities: []

  - name: visual-kit
    summary: 기존 — C25 공유 시각 부품·의미 색 변수 (codekb 참조). 델타 칩 묶음이 이 안에 더해진다 (검토 R-01 — 독립 구성 요소가 아니라 visual-kit의 변경)
    behaviour: >
      변경: (1) DeltaChip 부품 — 기호+글자 병행, 색은 goodDirection 기준, 분모 불성립 "— 신규",
      긴 단서는 Popover(FR5); (2) 빈 상태 규격 부품과 ✓ 톤 변형(FR10.1); (3) 금액 센트 생략·
      시간 일 병기 형식 함수 2종 — 기존 형식 함수 불변(NFR8); (4) 색 통일(FR9.1)의 기준점 —
      화면별 로컬 색 참조를 기존 --atlas-g-* 변수 참조로 치환(보이는 색 불변이 기본).
      경계(messages·shell-context만 가져옴, 데이터 무지)는 그대로 — 데이터 카드는 넣지 않는다.
    responsibilities:
      - 기존 책임 + DeltaChip·빈 상태 규격·형식 함수 2종 + 색 변수 승격 기준점
    depends_on: []
    dependents:
      - component: ValueInsightsScreens
        interaction: 칩·빈 상태·형식 함수 재사용
      - component: web-u3-hierarchy-people
        interaction: 빈 상태·형식 함수 재사용
      - component: web-u8-reports-analytics
        interaction: 보고 6카드·히어로의 DeltaChip 사용
    external_dependencies: []
    entities: []

  - name: web-u2-ingestion
    summary: 기존 — 설정 화면 (codekb 참조)
    behaviour: >
      설정 화면에 ValueInsightsScreens의 기준선 입력 칸을 직접 배치한다(화면 수정, 재구성 아님 —
      금지 규칙 없는 화면 간 가져오기 방향, U15 선례).
    responsibilities:
      - 기존 책임 + 기준선 칸 배치
    depends_on:
      - component: ValueInsightsScreens
        interaction: BaselineSettingsSection 직접 배치
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u3-hierarchy-people
    summary: 기존 — 대시보드·계층 화면 (codekb 참조)
    behaviour: >
      대시보드 2단 재배치(리드 문장 -> 히어로 -> 2열 그리드)·최대 폭 1440·접힌 "표로 보기"에
      규모 행 추가(FR1.2·FR7). 리드 문장·보증 카드·절감 카드는 **자리 제공**으로 받는다 —
      대시보드가 자리를 정의하고 ValueInsightsScreens가 등록(C26 선례, 검토 R-03) —
      이 단위는 새 단위를 가져오지 않는다. U18 카드 규격·접힘·온보딩 조건은 재구성 없이
      재배치만(FR7.4).
    responsibilities:
      - 기존 책임 + 2단 배치·최대 폭·규모 행·새 자리 제공
    depends_on:
      - component: visual-kit
        interaction: 빈 상태·형식 함수 재사용
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u4-decisions-time
    summary: 기존 — 인텐트 상세·그래프·피드 (codekb 참조)
    behaviour: >
      피드 연속 접기(순수 묶음 계산 + FeedGroupRow, A·R·D 비접힘, 필터 전 판정 — FR8.2)와
      의사결정 그래프 라벨 겹침 처리(순수 배치 계산 + 포커스 그룹 툴팁 — FR8.1). 요약 탭의
      지렛대 줄은 기존 숫자 자리 체계(C26)로 받는다 — 다른 단위 화면 가져오기 금지 경계
      (NFR11.11)가 유지된다(검토 R-03). 기존 확인 내용(배지·사람·필터·?event=)은 유지(FR8.3).
    responsibilities:
      - 기존 책임 + 피드 접기·라벨 처리·요약 탭 자리 제공
    depends_on: []
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u5-cost
    summary: 기존 — 비용 화면 (codekb 참조)
    behaviour: >
      에이전트별 도넛의 팔레트 분리(단색 농도 스케일 권장 — FR9.2). 합계·표의 센트 유지(FR10.2).
    responsibilities:
      - 기존 책임 + 도넛 팔레트 분리
    depends_on: []
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u8-reports-analytics
    summary: 기존 — 보고 화면·히어로 자리 (codekb 참조)
    behaviour: >
      보고 "직전 기간 대비" 6카드와 대시보드 히어로 카드(HeroSlot)의 델타를 visual-kit의
      DeltaChip 규격으로 교체 — 비용 카드 겹침 버그가 함께 고쳐진다(FR5.4). 히어로 "사람 차례"
      카드 보조 문구를 지렛대 축약형으로 교체(144px 상한 유지 — 목업 1절), 값은
      ValueMetricsEngine API에서 받는다.
    responsibilities:
      - 기존 책임 + 델타 칩 교체·지렛대 보조 문구
    depends_on:
      - component: visual-kit
        interaction: DeltaChip 규격 사용
        style: sync
      - component: ValueMetricsEngine
        interaction: 히어로 지렛대 값·델타 값 (API 경유)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u9-traceability
    summary: 기존 — 추적 화면 (codekb 참조)
    behaviour: >
      목록 줄의 "도입 전" 표시(배지 앞세움·끊김 보조 글자 — FR6.1, 목업 4절). 기존 not-yet
      표시 선례를 따른다.
    responsibilities:
      - 기존 책임 + 도입 전 줄 표시
    depends_on: []
    dependents: []
    external_dependencies: []
    entities: []
```

## 구성 요소 다이어그램

```mermaid
flowchart LR
  subgraph New["새 구성 요소"]
    VME["ValueMetricsEngine (서버 집계)"]
    BS["BaselineStore (기준선 저장)"]
    VIS["ValueInsightsScreens (화면 부품)"]
  end
  subgraph Existing["기존 (문으로 읽기)"]
    U3["server-u3 (인원·완료)"]
    U4["server-u4 (승인자·dispositions·시간)"]
    U5["server-u5 (비용)"]
    U8["server-u8 (핵심 지표 문 노출)"]
    U9["server-u9 (사슬 연결률)"]
    AS["app-settings (구역 파일)"]
    VK["visual-kit (DeltaChip 묶음 추가)"]
  end
  subgraph Screens["기존 화면"]
    W2["web-u2 설정 (직접 배치)"]
    W3["web-u3 대시보드 (자리 제공)"]
    W4["web-u4 상세 (자리 제공 C26)"]
    W8["web-u8 보고·히어로"]
  end
  VME --> U3
  VME --> U4
  VME --> U5
  VME --> U8
  VME --> U9
  VME --> BS
  BS --> AS
  VIS --> VME
  VIS --> BS
  VIS --> VK
  W2 --> VIS
  W8 --> VK
  W8 --> VME
  W3 --> VK
  VIS -.->|자리 등록 C26| W3
  VIS -.->|자리 등록 C26| W4
```

<!-- Text fallback: ValueMetricsEngine이 U3·U4·U5·U8·U9의 문과 BaselineStore를 읽어 파생 지표를 집계하고, BaselineStore는 app-settings 새 구역에 저장한다. ValueInsightsScreens가 API를 부르는 화면 부품을 소유하고, 대시보드(web-u3)·요약 탭(web-u4)에는 자리 등록으로 끼우며(점선 — import 아님), 설정(web-u2)만 직접 배치다. web-u8과 web-u3는 visual-kit의 DeltaChip 묶음을 쓰고, web-u8은 히어로 값도 ValueMetricsEngine API에서 받는다. -->

## 구성 요소 요약

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| ValueMetricsEngine | 파생 지표 서버 집계 한 곳 | server-u3·u4·u5·u8·u9, BaselineStore | ValueInsightsScreens, web-u8 | — |
| BaselineStore | 기준선 저장·검증 | app-settings | ValueMetricsEngine, ValueInsightsScreens | Baseline |
| ValueInsightsScreens | 가치 화면 부품 소유 (자리 등록으로 전달) | ValueMetricsEngine, BaselineStore, visual-kit | web-u2 (직접 배치) | — |
| visual-kit (변경) | DeltaChip·빈 상태·형식 함수·색 승격 기준점 | — | ValueInsightsScreens, web-u3, web-u8 | — |

## 엔티티 소유

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Baseline | BaselineStore | mode (실제/샘플 구역당 1건) | mode, hourlyRate, currency, hoursPerTopFr, updatedAt | 없음 |

(파생 지표 값들은 스냅샷에서 매번 계산되는 값이라 엔티티가 아니다 — 저장되는 것은 Baseline뿐.)

## 외부 의존

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| BaselineStore | 앱 데이터 폴더 (app-settings 경유) | other | 구역 파일 저장 — 새 실행 의존 아님 |

새 실행 의존·차트 라이브러리·폰트 없음(NFR10) — `package.json` 무변경이 목표.

## 기존 구성 요소 변경 (새 구성 요소가 아닌 수정)

| 기존 구성 요소 | 변경 | 근거 |
|---|---|---|
| server-u8-reports-analytics | 기존 핵심 지표 계산 함수의 문 노출(응답 불변) — 검토 R-05 | FR4.3 ①, NFR7 |
| server-u9-traceability | `trace-state.ts` 도입 전 판정 확장 (규칙은 FD, R-11 선행) | FR6.2·FR6.4 |
| record-reader | (Could) test-results.md 보수적 파서 + 스냅샷 적재 — 검토 R-02 | FR11, NFR11 |
| app-settings | 구역 소유자 표에 baseline·baseline-demo 추가 | FR2.4 |
| visual-kit | DeltaChip·빈 상태 규격·형식 함수 2종 추가, `--atlas-g-*` 색 변수 승격 기준점 — 검토 R-01 | FR5·FR9.1·FR10 |
| web-u3 | 대시보드 2단 재배치·최대 폭 1440·"표로 보기" 규모 행·새 자리 제공 | FR1.2·FR7 |
| web-u8 | 보고 6카드·히어로 델타 칩 교체, 히어로 지렛대 보조 문구 | FR1.1·FR5.4 |
| web-u4 | 피드 연속 접기, 그래프 라벨 겹침 처리, 요약 탭 자리 제공(C26) | FR1.3·FR8 |
| web-u9 | 추적 목록 도입 전 줄 표시 | FR6.1 |
| web-u5 | 도넛 팔레트 분리, 센트 유지 확인 | FR9.2·FR10.2 |
| web-u2 | 설정 화면에 기준선 칸 직접 배치 | FR2.1 |

## Rationale (경계 근거)

| Component | 분리 근거 — 왜 별도 building block인가 |
|---|---|
| ValueMetricsEngine | **변경 이유가 다름**: 가치 주장의 수식·조각은 요구가 바뀔 때마다 움직이지만 원천 단위(시간·비용·추적)는 안 움직인다. **제약이 강제**: 보증 ④(U9 소유)까지 묶으려면 "앞 번호만 가져옴" 규칙상 U9 뒤여야 하고, U8 확장(대안 B)은 이 규칙에 걸려 보증만 떨어져 나가 응집이 깨진다. 분산(대안 C)은 화면이 네 API를 부르고 과장 방지 분기가 네 곳에 흩어진다. **선례 재사용**: U8 value-metrics의 "순수 계산+슬롯+no-store" 패턴을 그대로 복제할 수 있어 구현 위험이 낮다. — Alternatives Rejected: B(U8 확장+U9 분리), C(소유 단위 분산). 상세는 decisions.md ADR-001. |
| BaselineStore | **유일하게 저장되는 데이터**: 파생 지표 중 Baseline만 사용자 입력·영속이라 계산부와 수명이 다르다. 구역 파일 소유(선례: U6 catalog)가 명확해야 실제/샘플 분리(FR12)와 조회 전용 원칙(NFR5)이 지켜진다. — Alternatives Rejected: 기존 settings 구역 필드 추가(소유가 U2에 남아 경계가 흐려짐). ADR-003. |
| ValueInsightsScreens | **부품 소유와 배치 책임의 분리**: 세 카드의 데이터 계약은 ValueMetricsEngine과 함께 움직이고, 배치(2단 그리드·최대 폭)는 대시보드(U18 선례)와 함께 움직인다 — 변경 이유가 달라 두 책임을 가른다(Q2 A). 전달은 자리 등록(C26)이라 자리 주인의 경계(web-u4 가져오기 금지)가 유지된다(검토 R-03). visual-kit에 넣는 대안은 "visual-kit은 데이터를 모름" 경계(BR83.2)와 충돌. ADR-002. |
| DeltaChip 묶음 (visual-kit 변경 — 독립 구성 요소 아님) | **여러 화면이 공유하는 표시 규격**: 보고 6카드+히어로 4카드+새 카드가 같은 규격을 써야 FR5.4가 성립 — 공유 지점은 C25 visual-kit 하나뿐(NFR11). 데이터 없는 표시 전용이라 visual-kit 경계에 맞고, 별도 구성 요소로 선언하면 포함/의존 관계가 이중으로 선언된다(검토 R-01의 근본 원인) — visual-kit의 변경으로 흡수. ADR-005. |

## Assumptions & Open Questions

- [assumption] 새 서버·화면 **폴더 번호**는 기존 u1~u9 다음인 u10이 자연스럽다(ESLint "앞 번호만" 규칙에 u10 행 추가). 요청·추적에 쓰는 **작업 단위 번호**(U22~)는 Units Generation·Delivery Planning이 정한다 — 폴더 번호와 작업 단위 번호는 다른 체계다(검토 R-07).
- [assumption] 지렛대·절감·보증 (2)(3)의 정확한 수식, "도입 전" 판정 규칙과 "추적 기록" 정의(R-11), 리드 문장 전 조각 공백 처리, 델타 "좋은 방향" 메타데이터의 서버/화면 위치는 FD가 확정한다 — 목업·스토리의 FD 전달 목록 그대로.
- [assumption] 대시보드·요약 탭의 "자리"가 기존 자리 체계(C26 숫자 자리·카드 자리)로 충분한지, 새 자리 종류가 필요한지는 Contract Design/FD가 자리 계약을 적으면서 확정한다 — 어느 쪽이든 자리 주인이 새 단위를 가져오지 않는 방향은 불변.
