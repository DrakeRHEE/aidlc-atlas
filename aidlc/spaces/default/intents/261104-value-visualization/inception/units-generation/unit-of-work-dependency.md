# 작업 단위 의존 — 시각화 개선 인텐트

> 입력: `unit-of-work.md`(U9~U14), `inception/domain-design/components.md`(구성 요소 의존), `decisions.md`(ADR-002·005: 앞 단위 화면은 숫자 자리로 받음). 이 문서는 "무엇이 무엇을 필요로 하는가"만 적는다. 만드는 순서와 중요 경로는 다음 단계(전달 계획)가 정한다.

## 의존 그래프

```mermaid
flowchart LR
  U9["U9 u9-traceability (service)"] --> U10["U10 u10-visual-kit (library)"]
  U9 --> U11["U11 u11-intent-detail (ui)"]
  U11 --> U10
  U12["U12 u12-dashboard-hero (service)"] --> U10
  U13["U13 u13-cost-report-charts (service)"] --> U10
  U13 --> U12
  U14["U14 u14-polish-fixes (ui)"] --> U10
  U14 --> U11
  U14 --> U12
  U14 --> U13
```

글 설명: 화살표는 "앞쪽이 뒤쪽을 필요로 한다"다. U10은 아무것도 필요로 하지 않는다. U11·U12는 U10만, U9는 U10과 U11(추적 탭이 상세의 탭 틀 안에 들어감), U13은 U10과 U12(ValueMetrics와 보고 화면의 히어로·주 묶음 위에 증감·히트맵을 더함), U14는 U10·U11·U12·U13(모든 숫자 카드 규격 통일과 화면 다듬기가 새 상세·히어로·비용 화면을 대상으로 함)을 필요로 한다. 순환은 없다. Should(U13)를 하지 않기로 하면 전달 계획에서 U14 → U13 줄을 지우고 U14의 비용 화면 몫을 지난 화면으로 줄인다.

## 의존 이유

| 단위 | 필요로 하는 단위 | 이유(코드·시험이 무엇을 필요로 하나) |
|---|---|---|
| U9 | U10 | 게이지·상태 배지·공통 색 부품, 숫자 자리 id `intent.detail.trace*` |
| U9 | U11 | 추적 탭 몸통이 들어갈 탭 틀과 자리(끝-끝 시험이 `?tab=trace`를 연다) |
| U11 | U10 | 페이즈 색, 종류 배지 부품, 날짜 형식, TimeRules의 대기 구간 |
| U12 | U10 | 숫자 카드·스파크라인, TimeRules의 사람 대기 합치기·주 자르기, 숫자 자리 id `dashboard.hero` |
| U13 | U10 | 모델·에이전트 색, 한 줄 값 색, 스파크라인, TimeRules의 요일·시 자르기 |
| U13 | U12 | ValueMetrics(주 묶음·범위)와 보고 화면 쪽 공통 코드 위에 증감·히트맵을 더함 |
| U14 | U10 | U10이 선언한 아바타·스켈레톤의 구현을 채움(C25), 색·날짜 형식 |
| U14 | U11 | 종류 배지·완료 진행률이 들어갈 새 상세 머리·피드 |
| U14 | U12 | "모든 숫자 카드" 세 줄 규격(AC7.1.1)에 히어로 카드가 들고, 두 단위 모두 대시보드 배치를 고침 |
| U14 | U13 | 비용 화면(도넛·선)에 색 넓히기·카드 규격을 맞추고, 두 단위 모두 비용 화면을 고침 |

## 단위 사이 연결 지점

| 연결 | 제공 | 사용 | 방식 |
|---|---|---|---|
| 공통 시각 부품·색·날짜 형식 | U10(앱 틀 안 VisualKit) | U9, U11, U12, U13, U14 | 같은 프로세스 안 화면 모듈 가져오기(`src/web/app-shell/` 문) |
| 시간 규칙(C12) 추가 함수 | U10(`src/shared/time-rules`) | U11, U12, U13 | 순수 함수 가져오기(`index.ts`만) |
| 숫자 자리 id(C13) | U10(U3 `SLOT_OWNERS`) | U9(`intent.detail.trace*` 채움), U12(`dashboard.hero` 채움), U11(추적 자리 그림) | 단위 등록(`register.ts`의 `slots`) |
| 상세 탭 틀과 주소 | U11(`?tab=`) | U9(추적 탭), U7 시연 가이드 | 주소 query와 숫자 자리 |
| ValueMetrics 서버 모듈 | U12(U8 안 `value-metrics/`) | U13(증감·히트맵 확장) | 서버 모듈 문(`scope()`, `weekWindow()`, 캐시 슬롯 — contract-summary.md C28). U13의 HTTP는 새 경로(C22·C23) |
| 추적 API | U9 서버 | U9 화면 | HTTP `/api/v1`(새 경로) |
| 단계 실행·사건, 주별 비용 문 | U12(U4·U5 `index.ts`에 더함) | U12·U13의 ValueMetrics | 서버 모듈 가져오기(앞 단위 문만, C20) |
| 감사 항목 시각, 날짜별 비용 문 | U13(U4 `scopeAuditTimes`, U5 `CostLedger.daily`를 더함) | U13 ValueMetrics·비용 경로 | 서버 모듈 가져오기(C20) |
| 인텐트 진행률 | U14(U3 서버 `GET /intents/progress`) | U14 화면(목록·상세 머리) | HTTP `/api/v1`(새 경로, C29) |

## 같이 만들 수 있는 단위

- U10은 다른 단위 없이 만들 수 있다.
- U10이 있으면 **U11과 U12**는 서로 의존이 없어 각자의 사본에서 같이 만들 수 있다.
- U11이 있으면 **U9**는 U12·U13과 의존이 없다. U12가 있으면 **U13**은 U9·U11과 의존이 없다. U14는 U9와 의존이 없다.
- 맞는 위상 순서는 여럿이다. 어느 것을 고를지는 전달 계획이 정한다.
- 서로 의존이 없는 단위가 같이 고칠 수 있는 기존 파일: 화면·서버 `register.ts` 목록, 메시지 카탈로그(ko·en), `vitest.config.ts`, `eslint.config.js`, 앱 틀 사이드바 메뉴(U9 "추적"), U5 `index.ts`(U12 주별 비용, U13 날짜별 비용). 규칙: 같은 파일을 고치는 두 단위는 같은 사본에서 동시에 만들지 않고, 나중에 들어가는 단위가 먼저 들어간 `main` 위에서 다시 `npm run verify`를 돈다(1인·`main` 직접 커밋이라 위험은 낮음). 각 단위의 코드·시험은 자기 의존 단위와 지금 프로젝트만으로 통과해야 한다.

## 걷는 뼈대

이 인텐트는 `classic`(뼈대 끔, team.md)이라 첫 단위를 통합 조각으로 만들지 않는다. 각 단위는 끝날 때 `npm run verify`로 확인한다.

## 단위 목록 (원본)

```yaml
units:
  - name: u9-traceability
    kind: service
    depends_on: [u10-visual-kit, u11-intent-detail]
  - name: u10-visual-kit
    kind: library
    depends_on: []
  - name: u11-intent-detail
    kind: ui
    depends_on: [u10-visual-kit]
  - name: u12-dashboard-hero
    kind: service
    depends_on: [u10-visual-kit]
  - name: u13-cost-report-charts
    kind: service
    depends_on: [u10-visual-kit, u12-dashboard-hero]
  - name: u14-polish-fixes
    kind: ui
    depends_on: [u10-visual-kit, u11-intent-detail, u12-dashboard-hero, u13-cost-report-charts]
```
