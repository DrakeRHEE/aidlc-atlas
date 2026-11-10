# 접근성 점검표 — 가치 파생 지표와 화면 다듬기

> 입력: `mockups.md`, `interaction-spec.md`, `inception/requirements-analysis/requirements.md`(NFR3), `inception/user-stories/stories.md`, `inception/practices-discovery/team-practices.md`. 기준: **axe 위반 등급 무관 0건, 라이트·다크 둘 다**(team.md — 요구 설명의 "심각·중대 0건"은 최소 조건으로 읽음), WCAG 2.1 AA, 키보드 조작, 색만으로 구분 금지.

## 공통 (모든 새·바뀐 화면)

- [ ] axe 자동 검사 라이트·다크 0건 — 기존 e2e `axe.ts` 헬퍼 + `watchProblems` 재사용(team.md)
- [ ] 모든 새 상호작용 요소 키보드 도달·조작 가능, 포커스 표시 유지
- [ ] 새 문구 전부 ko·en (NFR8)
- [ ] 기록에서 온 글자는 React 글자 자식으로만 (NFR2)

## 부품별

| 부품 | 점검 항목 |
|---|---|
| DeltaChip | ▲▼— 기호는 `aria-hidden`, 뜻은 글자로; 색은 보조 신호(기호+글자가 1차 — NFR3); `[i]` Popover: Tab 포커스·Enter/Space 열기·Esc 닫기·닫으면 포커스 복귀; **글자 대비 4.5:1**(검토 R-04 — 3:1은 그래픽 전용), 긍정·주의·중립 세 색 모두 라이트·다크에서 확인 |
| LeadSentence | 평문 한 문장으로 읽힘; 강조는 굵기+토큰(색 단독 아님); 로딩 스켈레톤은 `aria-hidden` |
| SavingsCard | `[추정]` 배지는 글자; 근거 펼침 `aria-expanded`; 미입력 안내의 `[설정으로 가기]`는 링크/버튼으로 키보드 도달; 통화 불일치 안내는 글자(아이콘 단독 아님) |
| GovernanceAssuranceCard | 행별 링크는 실제 `<a>`(Enter 이동 — AC4.2.1); "집계 대상 없음"은 글자; 4개 값의 수치는 라벨과 함께 읽힘 |
| BaselineSettingsSection | 입력 위 가시 라벨; 오류는 해당 입력 아래 글자(AC2.1.2, 색 단독 아님); 통화 Select 화살표 조작; 저장 비활성 사유가 화면에 보임; 저장 실패 오류도 글자로·입력값 보존(검토 R-07) |
| FeedGroupRow | 토글 button + `aria-expanded`; Enter/Space; 접힘 줄 텍스트에 건수·단계 포함("답변 12건, practices-discovery"); 펼침 후 포커스는 토글에 유지 |
| GanttStageLabelTooltip | 라벨 영역 전체가 하나의 Tab 정지점(포커스 그룹), 그룹 안은 좌우 화살표 이동(검토 R-09 — Tab 정지점 수십 개 방지), `aria-label`=단계명, 포커스 시 툴팁·Esc 닫기(AC8.1.2); 호버 전용 아님 |
| TraceListRow | `[도입 전]` 배지는 글자 배지; 끊김 보조 글자도 대비 기준(4.5:1) 충족 — 회색이어도 axe 통과 수준 |
| EmptyState | ✓ 아이콘은 장식(`aria-hidden`), 뜻은 문구로; 행동 버튼 키보드 도달 |
| 비용 도넛 | 색 분리 뒤에도 글자 병기(기존) 유지 — 색이 유일한 구분자가 아님; 농도 스케일 인접 단계와 배경의 대비 3:1 |

## 화면 수준

- [ ] 대시보드 재배치(US7) 후 제목 계층(h1→h2) 순서 유지 — 리드 문장은 h1 아래 본문, 카드 제목은 h2/h3 일관
- [ ] 2열→1열 쌓임(900px 미만 — 새 경계 없음, mockups.md 11절)에서 읽기 순서 = DOM 순서(왼쪽 열 먼저); 900px 이상은 2열 유지
- [ ] 보고 6카드 델타 칩 교체 후 카드 라벨-값-델타 읽기 순서 유지
- [ ] 그래프 라벨 숨김이 스크린리더 정보 손실이 아님(히트 영역 aria-label로 전 단계명 제공)
- [ ] 피드 접기에서 A·R·D는 항상 개별 — 접힘으로 인해 중요 이벤트가 읽히지 않는 일 없음
- [ ] `prefers-reduced-motion`: 접기/펼침·팝오버 애니메이션 비활성(기존 체계 따름)
- [ ] 다크 테마에서 `--atlas-g-*` 전 변수 대비 재검(라이트와 동일 기준)

## 시험 연결 (Build and Test에서 확인)

- 새·바뀐 화면 e2e에 axe 라이트·다크 검사 포함(기존 헬퍼), 콘솔 오류 0건(`watchProblems`)
- 키보드 시나리오: `[i]` 팝오버, 근거 펼침, 피드 접기, 그래프 라벨 포커스 — 각 1개 이상 e2e 단언
- 델타 칩 "색만 구분 금지" — 기호+글자 존재 단언

## Assumptions & Open Questions

- [assumption] 기존 화면 중 이번에 손대지 않는 곳의 접근성은 기존 시험이 계속 지킨다 — 이 점검표는 새·바뀐 부분만 다룬다.
