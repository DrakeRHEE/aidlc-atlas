# 작업 단위 의존 관계 — AIDLC Atlas

> 입력: `unit-of-work.md`, `inception/domain-design/components.md`(구성 요소 의존 방향), `inception/domain-design/decisions.md`.
>
> 이 문서는 무엇이 무엇에 기대는지(모양)만 적는다. 만드는 순서와 가장 긴 경로는 Delivery Planning이 정한다.

## 의존 관계

"A → B"는 "A가 B에 기댄다"(A의 코드나 테스트가 B의 코드가 있어야 빌드·통과된다)는 뜻이다.

| 단위 | 기대는 단위 | 기대는 이유 |
|---|---|---|
| U1 u1-walking-skeleton | — | 첫 단위. 앱 틀, 최소 데모 기록, 상태·인텐트 목록 읽기를 스스로 갖는다 |
| U2 u2-ingestion | U1 | U1의 RecordReader·SourceRegistry·앱 틀을 넓힌다 |
| U3 u3-hierarchy-people | U2 | 사람 연결에 감사 기록·Git 이력 읽기가, 관리자 지정·매핑표 저장에 AppSettings가 필요하다 |
| U4 u4-decisions-time | U3 | 결정자 표시에 PeopleResolver가, 이벤트를 팀·프로젝트·조직에 붙이는 데 OrgDirectory가, 숫자를 채울 대시보드·상세 자리가 필요하다 |
| U5 u5-cost | U3 | 비용을 팀·프로젝트·조직으로 합산하는 데 OrgDirectory가, 숫자 자리가 필요하다 |
| U6 u6-governance | U3 | 플러그인·버전·문서를 프로젝트·스페이스에 붙이는 데 OrgDirectory가, 프로젝트 상세 자리가 필요하다 |
| U7 u7-demo | U4, U5, U6 | 시연 8장면이 추적(U4)·성과(U4, U5)·거버넌스(U6) 화면으로 이동해야 끝까지 재생된다 |
| U8 u8-reports-analytics | U4, U5, U6 | 기간 요약에 시간 계산 모듈·의사결정 수(U4), 비용(U5), 조직 비교의 플러그인 적용률(U6)이 필요하다 |

전이 의존(예: U4 → U3 → U2 → U1)은 표에 다시 적지 않는다. 아래 edge 블록도 바로 기대는 단위만 적는다.

```mermaid
graph LR
  U2[U2 수집 완성] --> U1[U1 걷는 뼈대]
  U3[U3 계층과 사람] --> U2
  U4[U4 의사결정과 시간] --> U3
  U5[U5 비용] --> U3
  U6[U6 거버넌스] --> U3
  U7[U7 시연] --> U4
  U7 --> U5
  U7 --> U6
  U8[U8 보고와 분석] --> U4
  U8 --> U5
  U8 --> U6
```

<!-- Text fallback: 화살표는 "기댄다"를 뜻한다. U2는 U1에, U3은 U2에 기댄다. U4, U5, U6은 각각 U3에 기댄다. U7과 U8은 각각 U4, U5, U6에 기댄다. 순환은 없다. -->

```yaml
units:
  - name: u1-walking-skeleton
    kind: service
    depends_on: []
  - name: u2-ingestion
    kind: service
    depends_on: [u1-walking-skeleton]
  - name: u3-hierarchy-people
    kind: service
    depends_on: [u2-ingestion]
  - name: u4-decisions-time
    kind: service
    depends_on: [u3-hierarchy-people]
  - name: u5-cost
    kind: service
    depends_on: [u3-hierarchy-people]
  - name: u6-governance
    kind: service
    depends_on: [u3-hierarchy-people]
  - name: u7-demo
    kind: ui
    depends_on: [u4-decisions-time, u5-cost, u6-governance]
  - name: u8-reports-analytics
    kind: service
    depends_on: [u4-decisions-time, u5-cost, u6-governance]
```

## 단위 사이 연결 지점

| 제공 단위 | 쓰는 단위 | 연결 지점 | 방식 |
|---|---|---|---|
| U1 | 모두 | 앱 틀(메뉴, 경로 표시, 화면 끼워 넣기 자리), JSON API의 기본 모양과 오류 응답 형태 | 화면 라우팅, 서버 API 등록 |
| U1 → U2 | U2 | RecordReader의 상태 파일·인텐트 목록 해석, SourceRegistry의 출처 모양 | 서버 안 함수 호출 |
| U2 | U3~U8 | 읽은 결과 스냅샷(안정적 레코드 식별자, 다 읽은 뒤 한 번에 바꿔 끼움) | 서버 안 함수 호출(당겨 읽기) |
| U2 | U3, U5, U6 | AppSettings 저장 창구(관리자 지정, 매핑표, 카탈로그) | 서버 안 함수 호출 |
| U2 | 모두 | 한국어/영어 문구 묶음, 상단 표시줄(데이터 모드, 마지막 읽기) | 화면 공용 모듈 |
| U3 | U4, U5, U6 | OrgDirectory(계층, 프로젝트 키, 팀 키, 인텐트 키), 대시보드·상세 화면의 숫자 자리 | 서버 안 함수 호출, 화면 자리 |
| U3 | U4 | PeopleResolver(클론 ID → 사람, 근거, 행위자 종류 판정의 바탕) | 서버 안 함수 호출 |
| U4 | U7, U8 | 시간 계산 모듈(참여 구간, 대기, 합계), 의사결정 이벤트·찾기 | 화면 공용 순수 함수 모듈, JSON API |
| U5 | U7, U8 | 기간·계층별 비용 합계 | 서버 안 함수 호출, JSON API |
| U6 | U7, U8 | 프로젝트 × 플러그인 적용 상태, 버전, 사내 문서 | 서버 안 함수 호출, JSON API |

브라우저 화면과 서버 사이는 모두 `127.0.0.1`의 JSON API다(Q4). 각 API의 정확한 모양은 Contract Design에서 정한다.

## 동시에 만들 수 있는 묶음

- **U4, U5, U6**: 모두 U3에만 기대고 서로 기대지 않는다. 각자 따로 만들 수 있다.
- **U7, U8**: 모두 U4·U5·U6에 기대고 서로 기대지 않는다. 각자 따로 만들 수 있다.
- U1, U2, U3은 한 줄로 이어진다.

올바른 위상 순서는 여러 개다(예: U4·U5·U6 사이, U7·U8 사이의 순서는 자유). 어느 순서로 갈지, 실제로 동시에 진행할지는 Delivery Planning이 정한다.

동시에 만들 때 각 단위는 자기가 기대는 단위와 현재 프로젝트 상태만으로 코드와 테스트가 통과해야 한다. 그래서:

- U4·U5·U6은 U3이 만든 숫자 자리를 각자 채우되, 같은 파일의 같은 부분을 고치지 않는다. 자리마다 채우는 단위가 하나다(대시보드 카드: 경과·의사결정은 U4, 비용은 U5. 프로젝트 상세: 경과는 U4, 비용은 U5, 플러그인 수·버전은 U6).
- 테스트용 데모 기록 조각은 단위마다 자기 이름 아래에 둔다(`unit-of-work.md` 단위 사이 규칙).
- U8은 U4의 시간 계산 모듈을 가져다 쓰고 따로 다시 만들지 않는다.

## 걷는 뼈대

- 의존 관계에서 첫 단위는 **U1 u1-walking-skeleton**이다. 기대는 단위가 없으므로 이 단위만으로 빌드되고 돈다.
- U1은 자기 최소 데모 기록, 데모 출처 하나, 상태 파일·인텐트 목록 해석, 원격 주소 자동 매핑, 앱 틀과 탐색·인텐트 목록 화면을 모두 갖는다. 그래서 다른 단위 없이 명령 한 번으로 앱을 띄워 조직 → 프로젝트 → 팀 → 인텐트 목록을 보여줄 수 있다.
- 실제 끝-끝 결과는 이 인텐트에 기록된, 요청자가 승인한 Construction 검증 명령으로 보여준다. 검증 명령과 기대 결과는 Delivery Planning이 확정한다.

## Assumptions & Open Questions

None.
