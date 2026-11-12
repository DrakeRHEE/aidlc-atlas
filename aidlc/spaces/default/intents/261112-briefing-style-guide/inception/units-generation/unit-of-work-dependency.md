# 작업 단위 의존 — 상황 브리핑과 화면 스타일 규격

> 입력: `unit-of-work.md`(U30~U46), `inception/domain-design/components.md`(구성 요소 의존)·`decisions.md`, `inception/requirements-analysis/requirements.md`(작업 순서 제약), `inception/user-stories/stories.md`(의존 표, 인수 기준), `units-generation-questions.md`(Q1 A, Q2 A, Approve Plan).
>
> 이 문서는 위상(무엇이 무엇에 의존하는가)만 적는다. 만드는 순서·임계 경로·Bolt 묶음은 Delivery Planning이 정한다. "A가 B에 의존한다"는 A의 코드나 시험이 빌드·통과하려면 B의 코드가 있어야 한다는 뜻이다. 간선이 없는 단위끼리는 각자 따로(서로의 작업이 없는 사본에서) 지을 수 있고, 그때도 자기 코드·의존 단위·지금 프로젝트만으로 시험이 통과해야 한다.

## 의존 목록 (A → B: A가 B에 의존)

| 단위 | 의존하는 단위 | 이유 |
|---|---|---|
| U30 u30-shared-helpers | — | 기존 코드만 옮긴다 |
| U31 u31-read-robustness | U32 | AC7.1.2가 오래된 출처에서 "오래 머문 단계"·"긴 사람 대기" 계산이 마지막 정상 읽기 시각을 쓰는지 확인한다. 그 계산 코드는 U32의 AnomalyDetector다 |
| U32 u32-anomalies | U30 | 새 서버 코드가 처음부터 `withStableSnapshot()`을 쓴다(AC8.1.5 규칙) |
| U33 u33-briefing-thread | U32 | 사실 묶음 재료에 특이점이 들고(FR2.1), 모두 버려진 브리핑은 특이점 목록을 보인다(AC3.3.2) |
| U34 u34-briefing-privacy | U33, U31 | 사실 묶음 생성 파일(U33) 위에 개인정보 규칙을 더하고, 오래됨(US2.4)은 U31의 SourceFreshness를 읽는다 |
| U35 u35-bedrock-client | U33 | BedrockGateway 포트(U33)에 실제 구현을 넣고, 실패 상태를 U33의 카드에 그린다 |
| U36 u36-briefing-controls | U34, U35, U38 | 미리보기는 가명 상태 묶음(U34)을 보이고, 동의·켜짐은 U35의 설정 저장에 더하며, 카드 규격은 U38의 엷은 배지를 쓴다 |
| U37 u37-style-foundation | — | 기존 CSS·TS 값만 옮긴다 |
| U38 u38-shared-components | U37 | 공용 부품이 토큰을 쓴다 |
| U39 u39-screens-shell-dashboard | U38 | 히어로·배지·페이지 틀 규격 위에서 화면을 다듬는다 |
| U40 u40-screens-intent-detail | U38 | 같은 이유 |
| U41 u41-screens-reports-cost | U38 | 같은 이유 + TableViewToggle |
| U42 u42-screens-lists-settings | U38, U36 | 같은 이유 + AC9.13.4가 새 브리핑 설정 부분(U35·U36)이 같은 규격인지 확인한다 |
| U43 u43-space-status-glossary | U32, U33, U38 | 팀 상황 수는 AnomalyDetector(U32), 용어 id는 사실 묶음(U33), 카드·배지는 U38 규격 |
| U44 u44-org-briefing | U36 | 조직 범위는 검증·캐시·실패·동의·샘플 규칙 전체(U33~U36)를 그대로 쓴다 |
| U45 u45-briefing-export-diff | U36 | 내보낼 브리핑과 저장된 직전 브리핑이 완성된 흐름(U33~U36)에서 온다 |
| U46 u46-empty-states | U37 | 빈 상태 부품이 토큰을 쓴다 |

## 기계가 읽는 간선

```yaml
units:
  - name: u30-shared-helpers
    kind: library
    depends_on: []
  - name: u31-read-robustness
    kind: service
    depends_on: [u32-anomalies]
  - name: u32-anomalies
    kind: service
    depends_on: [u30-shared-helpers]
  - name: u33-briefing-thread
    kind: service
    depends_on: [u32-anomalies]
  - name: u34-briefing-privacy
    kind: service
    depends_on: [u33-briefing-thread, u31-read-robustness]
  - name: u35-bedrock-client
    kind: service
    depends_on: [u33-briefing-thread]
  - name: u36-briefing-controls
    kind: service
    depends_on: [u34-briefing-privacy, u35-bedrock-client, u38-shared-components]
  - name: u37-style-foundation
    kind: ui
    depends_on: []
  - name: u38-shared-components
    kind: ui
    depends_on: [u37-style-foundation]
  - name: u39-screens-shell-dashboard
    kind: ui
    depends_on: [u38-shared-components]
  - name: u40-screens-intent-detail
    kind: ui
    depends_on: [u38-shared-components]
  - name: u41-screens-reports-cost
    kind: ui
    depends_on: [u38-shared-components]
  - name: u42-screens-lists-settings
    kind: ui
    depends_on: [u38-shared-components, u36-briefing-controls]
  - name: u43-space-status-glossary
    kind: service
    depends_on: [u32-anomalies, u33-briefing-thread, u38-shared-components]
  - name: u44-org-briefing
    kind: service
    depends_on: [u36-briefing-controls]
  - name: u45-briefing-export-diff
    kind: service
    depends_on: [u36-briefing-controls]
  - name: u46-empty-states
    kind: ui
    depends_on: [u37-style-foundation]
```

## 의존 그림

```mermaid
flowchart LR
  U30["U30 helpers"]
  U31["U31 read-robustness"]
  U32["U32 anomalies"]
  U33["U33 briefing-thread"]
  U34["U34 briefing-privacy"]
  U35["U35 bedrock-client"]
  U36["U36 briefing-controls"]
  U37["U37 style-foundation"]
  U38["U38 shared-components"]
  U39["U39 shell-dashboard"]
  U40["U40 intent-detail"]
  U41["U41 reports-cost"]
  U42["U42 lists-settings"]
  U43["U43 status-glossary"]
  U44["U44 org-briefing"]
  U45["U45 export-diff"]
  U46["U46 empty-states"]
  U32 --> U30
  U31 --> U32
  U33 --> U32
  U34 --> U33
  U34 --> U31
  U35 --> U33
  U36 --> U34
  U36 --> U35
  U36 --> U38
  U38 --> U37
  U39 --> U38
  U40 --> U38
  U41 --> U38
  U42 --> U38
  U42 --> U36
  U43 --> U32
  U43 --> U33
  U43 --> U38
  U44 --> U36
  U45 --> U36
  U46 --> U37
```

<!-- Text fallback: 화살표는 "의존한다"를 뜻한다. U32는 U30에, U31·U33은 U32에, U34는 U33과 U31에, U35는 U33에, U36은 U34·U35·U38에 의존한다. U38은 U37에, 화면 단위 U39·U40·U41은 U38에, U42는 U38과 U36에 의존한다. U43은 U32·U33·U38에, U44·U45는 U36에, U46은 U37에 의존한다. 의존이 없는 단위는 U30과 U37이다. 순환은 없다. -->

## 통합 지점

| 지점 | 사이 | 방식 | 계약 |
|---|---|---|---|
| withStableSnapshot | U30 → U32·U33·U43, 기존 서버 단위 | 서버 안 함수 호출 | 헬퍼 시그니처(Contract Design) |
| useResource | U30 → U32·U33·U35·U36·U43 화면, 기존 화면 단위 | 화면 안 훅 | 훅 시그니처·키 규칙 |
| SourceFreshness | U31 → U34(사실 묶음 오래됨), 화면 오래됨 배지 | 스냅샷 필드 | 스냅샷 모양에 더하기만(NFR5) |
| 특이점 API | U32 → U33·U43(서버), 화면(AnomalyApiReader) | HTTP GET `/api/v1/...`(경로 Contract Design) | 특이점 필드 여섯, 범위 |
| 사실 묶음 | U33 → U34(규칙 더하기), U43(용어 id), U44(조직 범위) | 서버 안 순수 함수 | FactPack·Fact 모양, 해시 규칙 |
| BedrockGateway 포트 | U33(포트·가짜) → U35(실제 구현) | 서버 안 인터페이스 | 요청·응답·결과 코드·사용량 |
| 브리핑 API | U33 → U35·U36(확장), U44·U45 | HTTP GET·POST(POST는 Origin 검사) | 요청·응답·결과 코드(Contract Design) |
| 설정·동의 API | U35(프로필·리전·모델) → U36(켜짐·동의) | HTTP GET·PUT | BriefingSettings·ConsentRecord 모양 |
| 앱 데이터 폴더 | U33(캐시 폴더) → U36(횟수 섹션)·U35·U36(설정 섹션) | app-settings 원자적 쓰기 | 섹션 `briefing`·`briefing-usage`, 폴더 `briefings/` |
| 화면 자리 | U32(팀 상세·요약 탭·대시보드 리드 영역) → U43(팀 상황 줄)·U44(조직 요약 줄) | app-shell 자리 등록 | 자리 id(SLOT_OWNERS) |
| 토큰·공용 부품 | U37·U38 → 모든 화면 단위, BriefingScreens | CSS 변수·visual-kit 부품 | 토큰 이름, 부품 속성 |
| ESLint 경계 | U32(새 폴더), U33(Bedrock 가져오기·진입 금지 문자열), U35(web-u2 허용) | `eslint.config.js`, `check-bundle.mjs` | 경계 메시지 |

## 병렬로 지을 수 있는 묶음

간선이 없는 단위끼리는 따로 지을 수 있다. 유효한 위상 순서는 여럿이다. 예를 들면 다음과 같다.

- 의존이 없는 시작점 둘: U30과 U37.
- U37 뒤에는 U38과 U46이 서로 의존하지 않는다. U38 뒤에는 U39·U40·U41이 서로 의존하지 않는다.
- 브리핑 흐름(U30 → U32 → U33 …)과 스타일 흐름(U37 → U38 → …)은 U36·U42·U43에서 만날 때까지 서로 의존하지 않는다.
- U33 뒤에는 U35와 U43(U38이 있으면)이, U31 뒤에는 U34(U33이 있으면)가 서로 의존하지 않는다.
- U36 뒤에는 U42·U44·U45가 서로 의존하지 않는다.

같은 파일을 고치는 단위들(예: U30과 U31의 snapshot, U32와 U40의 요약 탭, U37과 모든 화면 단위의 CSS)은 병렬로 지으면 합칠 때 충돌할 수 있다. 정적 스타일 시험과 부딪치지 않도록 새 화면 코드(U32·U33)는 직접 CSS를 두지 않고 Cloudscape 부품만 쓴다. 병렬로 지을지 하나씩 지을지는 Construction 진입 때 정한다.

## Assumptions & Open Questions

- [assumption] 뼈대를 쓰지 않는 범위(`classic`)라 첫 위상 단위를 통합 조각으로 만들 의무가 없다. 브리핑 흐름의 얇은 실은 U33이 맡는다(팀 관행 Q9 A, Q2 A).
- [assumption] U31 → U32와 U42 → U36 간선은 분해안 승인 뒤 인수 기준을 맞춰 보다 더했다(unit-of-work.md 가정). 이 간선이 없으면 AC7.1.2와 AC9.13.4를 그 단위 안에서 확인할 수 없다.
