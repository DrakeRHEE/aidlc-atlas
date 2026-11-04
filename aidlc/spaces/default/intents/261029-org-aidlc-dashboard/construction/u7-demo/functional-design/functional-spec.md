# 기능 명세 — U7 시연

> 입력: `entities.md`, `rules.md`(BR54~BR60), `inception/units-generation/unit-of-work.md`(U7), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(US1.4의 U7 몫, US5.1, US5.4), `inception/requirements-analysis/requirements.md`(FR11, FR12, FR15, NFR4, NFR7), `inception/domain-design/components.md`(DemoGuide, DemoDataset), `inception/refined-mockups/mockups.md`(시연 가이드 패널, 상단 막대, 역할 선택), `inception/contract-design/contract-summary.md`(C8, C13), 이 단계의 `functional-design-questions.md`(Q1 B, Q2 A, Q3 A + '샘플' 표기).
>
> 흐름과 상태 전이는 이 문서가 기준이다. 엔터티 관계(7절)와 규칙 요약(8절)은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

- 30분 시연(추적 → 성과 → 거버넌스)을 8장면으로 끝까지 재생한다: 장면마다 화면 이동, 볼 곳 강조, 발표 메모(US5.1, FR12).
- 샘플 데이터를 시연 규모로 채운다: Kiro 하니스 워크스페이스 billing을 더하고, 이 앱 저장소 자신의 기록을 다섯 번째 프로젝트로 센다(US1.4의 U7 몫, Q1 B).
- 청중 역할을 고르면 그 역할의 첫 화면을 연다(US5.4, FR15). 권한은 바꾸지 않는다.
- 화면 문구에서 실제 데이터가 아닌 것을 '샘플'이라고 부른다(요청자 요청).

이 단위가 만드는 스토리: US5.1, US5.4(`inception/user-stories/stories.md`). US1.4에서는 시연 규모 완성(AC1.4.1~AC1.4.3)을 맡는다(U1은 최소 기록).

## 2. 흐름

### W30 시연 재생

1. 사용자가 상단 막대 [▶ 시연 시작]을 누른다. `GET /demo/featured`로 대표 대상을 받는다(BR55).
2. 오른쪽 분할 패널이 열리고 장면 1을 보인다. 장면의 화면으로 이동한다(대상이 필요한 장면은 대표 key로 주소를 만든다).
3. 화면이 그려지면(최대 3초) 강조 대상을 찾아 테두리를 두르고 '강조됨: <이름>'을 알린다(BR56.2).
4. [다음]·[이전]으로 장면을 옮긴다. 장면 8의 [끝내기]·[닫기]·Esc는 패널을 닫고 포커스를 [시연 시작]으로 돌린다(BR56.4).
5. 시연 중 데이터 모드를 바꾸면 장면을 그대로 두고 대표 대상을 다시 받아 같은 장면 화면으로 다시 간다. 대상이 없으면 '이 모드에는 보여줄 데이터가 없습니다'(BR56.3).

### W31 대표 대상 고르기 (서버)

1. 스냅샷 dataMode가 demo면 `demo/demo-guide.json`을 읽어 key가 지금 스냅샷에 있는지 확인한다(BR55.1).
2. real이거나 설정이 없으면 인텐트 점수(사람 의사결정 수 + 비용 기록 5)로 고른다(BR55.2). U4·U5 입구 함수만 쓴다.

### W32 역할 고르기

1. 상단 막대 [역할 ▾]: 역할 없음, 경영진, 팀 리더, 확산 담당, 감사, 개발자.
2. 고르면 localStorage에 두고 그 역할의 첫 화면으로 이동한다(BR57.1). 앱을 / 로 열 때 한 번 첫 화면으로.

### W33 샘플 데이터 갖추기 (저장소)

1. `demo/workspaces/billing`(Kiro, demo-platform) 파일과 생성기 DEMO_INTENTS에 billing 인텐트 둘을 더하고 `npm run demo:audit`로 감사 기록을 만든다(BR54.1).
2. `demo/demo-guide.json`, U3 샘플 매핑표에 billing 클론 하나만 연결(미확인 참여자 생김).
3. 화면 문구 '데모' → '샘플'(BR58.1), 이 저장소 기록 배지(BR58.2).

## 3. 상태 전이

### 시연 패널 (GuideState)

```mermaid
stateDiagram-v2
    [*] --> closed
    closed --> scene: 시연 시작 (장면 1)
    scene --> scene: 다음 / 이전 / 데이터 모드 전환(장면 유지)
    scene --> noData: 대상 없음
    noData --> scene: 다음 / 이전 / 모드 전환으로 대상 생김
    scene --> closed: Esc / 닫기 / 끝내기 (포커스 → 시연 시작)
    noData --> closed: Esc / 닫기
```

텍스트 보기: 패널은 닫혀 있다가 [시연 시작]으로 장면 1에서 열린다. 다음·이전으로 장면을 옮기고, 모드를 바꿔도 장면은 그대로다. 장면에 필요한 대상이 없으면 '보여줄 데이터가 없습니다' 상태가 되고, 대상이 생기면 다시 장면을 보인다. Esc·닫기·끝내기는 언제나 닫고 포커스를 [시연 시작]으로 돌린다.

## 4. API (C8에 더함)

| 경로 | 매개변수 | 응답 data |
|---|---|---|
| `GET /demo/featured` | — | `{ mode, featuredProjectKey, featuredIntentKey, basis }` |

- C8에서 더한 것: `mode`, `basis`(config·auto·none). `featuredPersonId`는 쓰지 않는다(장면이 사람을 가리키지 않음, null로 둔다).
- 스냅샷 맞추기는 U5·U6과 같은 다시 확인 반복(5번 넘으면 409 READ_IN_PROGRESS). 읽기 전용, GET만.

## 5. 화면

| 화면 | 자리 | 내용 |
|---|---|---|
| 상단 막대 | U1 앱 틀 topBar 등록 | [▶ 시연 시작](시연 중이면 '시연 중'), [역할 ▾] |
| 시연 패널 | 오른쪽 분할 패널(앱 틀) | 막 이름, '1막 추적 · 3/3', 장면 제목, 발표 메모, [이전] [다음]/[끝내기] [닫기], 대상 없음 문구, 강조 실패 문구 |
| 강조 | 이동한 화면 위 | 주황 테두리(outline) + aria-live '강조됨: <이름>' |
| 이 저장소 배지 | 프로젝트 상세 머리(`project.header.badges`, 샘플 모드) | '이 앱의 실제 작업 기록' |
| 샘플 모드 안내 | 상단 막대 아래 한 줄 | '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다' |

장면 표(고정 데이터, mockups):

| 번호 | 막 | 이동 화면 | 강조 대상(data-testid) | 발표 메모 요지 |
|---|---|---|---|---|
| 1 | 추적 | `/` | 요약 카드 `[data-testid="dashboard-card-orgs"]` | 조직 전체 숫자를 한눈에 |
| 2 | 추적 | `/projects/<인코딩한 대표 프로젝트>` | 팀 목록 `[data-testid="project-space-table"]` | 프로젝트 = AI-DLC 워크스페이스, 팀 = 스페이스 |
| 3 | 추적 | `/intents/<인코딩한 대표 인텐트>` | 첫 승인 점 `[data-testid="u4-graph-point"][data-letter="A"]`(문서 순서 첫 것) | 누가 언제 무엇을 승인했는지 |
| 4 | 성과 | `/intents/<인코딩한 대표 인텐트>` | 단계 타임라인 `[data-testid="u4-timeline"]` | 단계별 경과·대기 시간 |
| 5 | 성과 | `/cost` | 모델별 비중 `[data-testid="u5-share-model"]` | 비용은 추정, Claude Code만 |
| 6 | 성과 | `/intents/<인코딩한 대표 인텐트>` | 산출물 영역 `[data-testid="u4-outputs"]` | 단계마다 무엇을 만들었는지 |
| 7 | 거버넌스 | `/plugins?tab=status` | 적용 현황 표 `[data-testid="u6-status-table"]` | 사내 도구 플러그인 적용 현황, 앱은 바꾸지 않음 |
| 8 | 거버넌스 | `/documents` | 문서 목록 `[data-testid="u6-documents-table"]` | 참고한 사내 문서 |

- 강조 선택자는 지금 코드에 있는 data-testid·data-* 속성이다(코드 생성 때 다시 확인). 찾지 못하면 그 장면은 강조 없이 '강조할 곳을 찾지 못했습니다'(BR56.2) — 끝-끝 시험이 샘플 데이터로 장면 8개 모두 강조 대상을 찾는지 확인한다.
- 용어 대응: 상위 문서(요구사항·스토리)의 '데모 모드'·'데모 데이터'는 화면의 '샘플 모드'·'샘플 데이터'다(BR58.1). BR58.1의 확인표: U1~U6 `messages.ts`의 '데모'가 든 문구 값 13곳, 그 글자를 확인하는 시험 5파일·끝-끝 3파일, README.
- 문구 키는 `u7.`로 시작하고 ko·en 모두 둔다. 발표 메모는 ko·en.

## 6. 샘플 데이터로 확인하는 기준

| 확인 | 기대 |
|---|---|
| 샘플 모드(이 저장소 포함, 기본) | 조직 3개(demo-data, demo-platform, 이 저장소 원격의 조직) + 미분류 1, 프로젝트 5개, 하니스 2종(Claude Code, Kiro), 미확인 참여자 1명 이상, 변경 요청·리뷰 지적 처리가 있는 인텐트 (AC1.4.1) |
| `ATLAS_DEMO_SELF=off` | 프로젝트 4개·조직 2개 + 미분류(시험 환경 기본) — AC1.4.1은 이 저장소 포함일 때만 채워짐 |
| billing | Kiro 2.10.4(버전 분포 '2.10.4 · Kiro · 1'; Kiro는 하나뿐이라 '최신보다 낮음'은 없음 — U6 BR48.2는 하니스별 비교이고, 이 저장소의 Claude Code 2.11.2도 orders와 같아 샘플 모드에는 '최신보다 낮음' 사례가 없다), 비용 '정보 없음 (다른 하니스)'(U5), 플러그인 '? 확인 불가 (이 하니스의 플러그인 설정은 아직 읽지 않습니다)'(U6) |
| 시연 | 장면 1~8이 차례로, 장면마다 강조 찾음, 3번째 장면에서 실제 모드로 바꾸면 3번째에 머물고(실제 출처가 없으면) '이 모드에는 보여줄 데이터가 없습니다' (AC5.1.1, AC5.1.2) |
| Esc | 패널 닫힘, 포커스 [시연 시작] (AC5.1.3) |
| 역할 '감사' / '확산 담당' | /decisions / /plugins?tab=status, 메뉴 모두 그대로 (AC5.4.1, AC5.4.2) |
| 실제처럼 등록 | 설정에서 demo/workspaces/orders를 로컬 출처로 등록 → 실제 모드에서 같은 프로젝트·인텐트·숫자 (AC1.4.2) |
| 저장소 검사 | demo/** 에 실제 이름·이메일·주소 없음 (AC1.4.3) |
| 문구 | 상단 '데이터: 샘플', [샘플 켜기], 이 저장소 프로젝트 '이 앱의 실제 작업 기록' 배지 |

U2~U6 시험의 샘플 기대값이 billing으로 바뀌면(프로젝트 수, 제외 건수, 확인 불가 칸 수, 버전 분포 등) 기대값만 고친다(확인 수 유지). '데모' 문구를 확인하는 시험도 기대 글자만 '샘플'로 고친다.

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
    SAMPLE_WORKSPACE ||--o{ SAMPLE_INTENT : "스페이스 안"
    DEMO_GUIDE_CONFIG ||--|| FEATURED_TARGETS : "샘플 모드"
    FEATURED_TARGETS ||--o{ SCENE : "대상이 필요한 장면"
    GUIDE_STATE ||--|| SCENE : "지금 장면"
    ROLE ||--|| ROLE_HOME : "첫 화면"
```

텍스트 보기: 샘플 워크스페이스는 인텐트 여럿을 가진다. 샘플 모드의 대표 대상은 시연 설정 파일에서 오고, 대상이 필요한 장면이 그것을 쓴다. 진행 상태는 지금 장면 하나를 가리킨다. 역할마다 첫 화면이 하나다.

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

| 묶음 | ID | 무엇 |
|---|---|---|
| 샘플 데이터 | BR54.1~BR54.4 | billing 더함, 이 저장소 다섯 번째, 실제 정보 없음, 실제로 등록해도 같음 |
| 대표 대상 | BR55.1~BR55.2 | 설정 / 자동 |
| 시연 가이드 | BR56.1~BR56.4 | 8장면, 강조, 모드 전환, Esc |
| 역할 | BR57.1~BR57.2 | 첫 화면, 권한 그대로 |
| 샘플 표기 | BR58.1~BR58.2 | '샘플', 이 저장소 배지 |
| 자리·소유 | BR59.1, BR60.1 | 상단 막대, U7 폴더 |

## 9. 오류와 가장자리 경우

| 경우 | 동작 |
|---|---|
| demo-guide.json의 key가 스냅샷에 없음 | 그 값만 null, 대상이 필요한 장면은 '보여줄 데이터가 없습니다' |
| demo-guide.json 깨짐 | 읽지 못한 기록 1 + 자동 고르기 |
| 실제 모드 출처 0개 | 대상 none, 장면 1·5·7·8은 각 화면의 빈 상태 + 같은 문구 |
| 강조 대상을 3초 안에 못 찾음 | 강조 없이 한 줄 |
| 패널이 열린 채 다른 메뉴로 이동 | 패널은 열린 채, 강조 없앰, [다음]은 다음 장면 화면으로 |
| 새로 고침 | 패널 닫힘(상태는 메모리) |
| localStorage 쓰기 불가(사생활 모드 등) | 역할은 이번 탭에서만 유지 |
| 저장된 역할 값이 모름 | 역할 없음 |
| 스냅샷 바뀌는 중 | 409 READ_IN_PROGRESS → 패널에 U1 오류 문구 |

## 10. 다른 단위와의 연결

- U1: 앱 틀의 topBar 등록, 이 단계에서 더하는 분할 패널 등록 자리(`registry.ts`·`ShellLayout.tsx`, 더하기만), 이 저장소를 샘플 출처로 넣는 규칙(ATLAS_DEMO_SELF), messages 문구 값('샘플').
- U2: 같은 수집 기능으로 billing을 읽음, 감사 기록 생성기(scripts/make-demo-audit.mjs)에 billing 인텐트 더함, 상단 데이터 모드 문구 값.
- U3: 샘플 매핑표에 billing 클론 하나, 이 단계에서 더하는 C13 자리 `project.header.badges`(`slots.tsx`·`ProjectDetailPage.tsx`, 더하기만), messages 문구 값.
- U4·U5: 대표 대상 점수(입구 함수만).
- U6: 플러그인 화면 경로, messages 문구 값.

## Assumptions & Open Questions

- [assumption] AC1.4.1은 이 저장소에 Git 원격(origin)이 있고 ATLAS_DEMO_SELF가 off가 아닐 때만 채워진다(BR54.2, Q1 B의 결과). 자동 시험은 가짜 origin의 임시 앱 루트로 확인하고, 실제 시연 환경은 README '시연 전 점검'으로 확인한다.
