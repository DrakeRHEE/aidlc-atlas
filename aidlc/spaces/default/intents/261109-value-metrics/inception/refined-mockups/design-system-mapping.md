# 디자인 시스템 매핑 — 가치 파생 지표와 화면 다듬기

> 입력: `mockups.md`, `interaction-spec.md`, `inception/requirements-analysis/requirements.md`(NFR3·NFR10·FR9), `inception/user-stories/stories.md`(US9), `inception/practices-discovery/team-practices.md`(번들 한도·axe 기준). 전부 Cloudscape 디자인 토큰 안에서 한다(FR9.3) — 새 차트 라이브러리·폰트·아이콘 팩 없음(NFR10).

## 1. 부품 → Cloudscape 매핑

| 부품 | Cloudscape 구성 | 비고 |
|---|---|---|
| LeadSentence | `Box` + `TextContent`(강조는 Box fontWeight/color 토큰) | 새 컴포넌트 없음 |
| DeltaChip | `Badge` 변형 또는 span+토큰, `[i]`는 `Popover`(dismissButton) | U10 MetricCard 보조 영역에 들어감 |
| SavingsCard | `Container`+`Header`, 근거 펼침은 `ExpandableSection` | 기존 비용 카드 "추정 근거" 패턴 재사용 |
| GovernanceAssuranceCard | `Container`+`ColumnLayout(1)`+행별 `Link` | 링크 목적지: 의사결정 찾기·추적 |
| BaselineSettingsSection | `Form`+`FormField`+`Input(type=number inputMode=decimal)`+`Select`(통화) | 기존 설정 화면 패턴 |
| FeedGroupRow | 기존 피드 줄 + U17 fold/unfold(버튼+`aria-expanded`) | 새 패턴 없음 |
| GanttStageLabelTooltip | SVG 히트 영역 + `Popover` | 기존 간트 레이어 확장 |
| EmptyState | 기존 Cloudscape empty state 패턴(`Box` 조합) 통일 | 9절 3곳 최소 |
| TraceListRow | 기존 줄 + `Badge`(도입 전) + `Box color="text-body-secondary"`(끊김) | 배지 색은 중립 계열 |
| 대시보드 최대 폭 | `AppLayout maxContentWidth={1440}` 또는 본문 컨테이너 max-width 1440px | Q3 A |
| 2열 그리드 | `Grid` (colspan 8/4 또는 7/5 — 구현에서 실측) | 900px 이상 2열 유지, 900px 미만 1열(기존 경계 재사용 — 새 경계 없음) |

## 2. 표기 형식 함수 (NFR8)

| 형식 | 함수 | 적용 |
|---|---|---|
| 금액 센트 생략 `$2,976` | **새 함수 추가** (기존 함수 불변) | 히어로·리드 문장만 (FR10.2) |
| 금액 센트 유지 `$2,976.16` | 기존 함수 그대로 | 비용 화면·상세·표 |
| 시간+일 병기 `561h (23.4일)` | **새 함수 추가** | 리드 문장·지렛대 표기만 (FR10.3) |
| 기존 시간 표기 | 기존 함수 그대로 | 기존 표·상세 불변 |

## 3. 의미 고정 색 — 공용 CSS 변수 (US9.1)

같은 의미는 전 화면에서 같은 변수 하나를 참조한다(AC9.1.1). 변수는 Cloudscape 토큰 값을 담는 `--atlas-g-*`로 두고, 라이트·다크에서 토큰이 알아서 바뀐다.

| 의미 | 변수 | 값(토큰 계열) |
|---|---|---|
| 결정 A(승인) | `--atlas-g-decision-approve` | 긍정(green) 계열 |
| 결정 R(변경 요청) | `--atlas-g-decision-reject` | 주의(red) 계열 |
| 결정 a(답변) | `--atlas-g-decision-answer` | 중립/정보(blue-gray) 계열 |
| 결정 D(지적 처리) | `--atlas-g-decision-disposition` | 보라/구분 계열 |
| 결정 RV(리뷰) | `--atlas-g-decision-review` | 청록/구분 계열 |
| 페이즈 5종 | `--atlas-g-phase-<name>` ×5 | 기존 페이즈 색 승격 |
| 플러그인 단계 | `--atlas-g-plugin-stage` | U17 `plugin.stage` 토큰 재사용 |
| 델타 좋은/나쁜/중립 | `--atlas-g-delta-good` / `-bad` / `-neutral` | 긍정/주의/중립 토큰 |

- 지금 화면별로 따로 정의된 색 참조를 이 변수로 **승격·치환**한다(의미·보이는 색은 유지, 참조만 통일). 어떤 파일이 어느 변수로 바뀌는지는 Domain Design/코드 계획이 열거한다.
- 시험이 의미별 색 참조가 공용 변수임을 확인한다(AC9.1.1 합격 기준).

## 4. 비용 도넛 팔레트 분리 (US9.2)

- 모델별 도넛: 기존 카테고리 팔레트 순서 유지.
- 에이전트별 도넛: 단색 농도 스케일(한 토큰 색의 밝기 단계) **권장** — Cloudscape 차트 토큰 안에서 가능하고, "에이전트가 많아져도 순서 충돌이 없다". 대안은 팔레트 뒤 구간 사용. 합격 기준은 첫 세 조각 색이 같은 순서가 아님(AC9.2.1)뿐이므로 구현이 토큰 제약 안에서 고른다.

## 5. 번들 규율 (NFR10)

- 진입 묶음 한도 709,610B, 현재 703,390B(여유 6,220B — team.md 실측).
- 리드 문장·델타 칩·지렛대 보조 문구는 대시보드/보고 기존 청크에 들어가는 작은 코드다. **절감 카드+거버넌스 카드가 커지면** 직전 인텐트의 지연 청크 선례(plugin-spread)대로 대시보드 하단 그리드를 지연 청크로 나누는 것을 Domain Design이 검토한다.
- 새 실행 의존·차트 라이브러리·폰트 없음 — `package.json` 무변경이 목표.

## 6. ko·en (NFR8)

새 문구 전부 두 언어: 리드 문장 템플릿, 델타 칩("전주"·"변화 없음"·"신규"), 절감 카드 문구(안내·추정·불일치), 보증 카드 제목·행 라벨, 기준선 라벨·오류 문구, "도입 전"(Before tracing), 빈 상태 문구, 접힘 줄("N건"). 기존 messages 체계(화면별 messages.ts)에 더한다.

## Assumptions & Open Questions

- [assumption] `--atlas-g-*` 변수의 정확한 토큰 바인딩(어느 Cloudscape 토큰인지)은 구현에서 기존 색을 그대로 승격하는 것이 기본이다 — 보이는 색을 바꾸는 것이 목적이 아니라 참조를 하나로 모으는 것이 목적(FR9.1).
- [assumption] 도넛 농도 스케일의 단계 수·방향(진한→옅은)은 구현이 axe 대비 기준을 지키는 안에서 정한다.
