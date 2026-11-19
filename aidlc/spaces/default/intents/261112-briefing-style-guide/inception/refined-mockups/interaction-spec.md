# 상호작용 규격 — 상황 브리핑과 화면 스타일 규격

> 입력: `mockups.md`, `inception/user-stories/stories.md`(US1~US13), `inception/requirements-analysis/requirements.md`(FR3·FR4 흐름, NFR1·NFR3), `refined-mockups-questions.md`(Q1~Q7 모두 A), `inception/practices-discovery/team-practices.md`(접근성·시험 관행). 부품 규격은 `.claude/knowledge/aidlc-design-agent/component-spec-template.md` 형식을 따른다.
>
> 반응형 열의 폭 구간은 이 앱의 경계를 쓴다: 1024px 미만(상단 표시줄 접힘, Q3 A), 1024~1599px, 1600px 이상(탐색 패널이 처음부터 펼쳐짐). e2e는 900·1280·1440·1920px에서 잰다. 모든 부품은 공통 기준 C1~C8(stories.md)을 지킨다.

## 1. 흐름

### F1 실제 모드에서 브리핑 만들기 (P3 팀 리더 — US3.1, US4.2, US3.4)

```
Flow: 실제 모드 브리핑 만들기
Persona: P3 팀 리더
Trigger: 팀 상세 또는 인텐트 요약 탭의 브리핑 카드에서 [만들기] 또는 [다시 만들기]
Steps:
  1. 브리핑 카드(켜짐, 아직 없음) -> [만들기] -> 서버가 검사 순서(1.5)대로 확인
  2. 캐시 적중 -> 결과 카드가 바로 보임 (모달 없음, 호출 없음)
  3. 캐시 없음 -> 미리보기 모달 (사실 요약, 전체 JSON 펼침, 생성 횟수)
  4. 미리보기 -> [보내기] -> 모달 닫힘, 카드에 Spinner, 초점은 카드 머리로
  5. 응답 -> 서버가 검증(버린 문장 셈) -> 결과 카드, 스크린 리더에 "브리핑을 만들었습니다. 버린 문장 N개"
Success outcome: 한 줄 요약 → 상태 판정 → 안건 → 특이점 → 다음 결정, 문장마다 근거 펼침
Error paths:
  - [취소] -> 모달 닫힘, 호출 없음, 횟수 그대로 -> 초점은 [만들기]로
  - 상한(횟수·입력 토큰) -> 모달 전에 막힘 -> 카드 안 warning Alert
  - 실패 다섯 가지 -> 카드 안 error Alert + 결과 코드 -> [만들기] 다시 켜짐(실패는 캐시 안 함)
  - 모든 문장 버림 -> "만들지 못함 — 버린 문장 N개" + 특이점 목록 + [다시 만들기] 켜짐
```

### F2 샘플 모드 (P1 교육자 — US3.7, Q7 A)

```
Flow: 샘플 브리핑 보기
Persona: P1 교육자
Trigger: 샘플 모드에서 브리핑 카드의 [만들기]
Steps:
  1. 브리핑 카드(스위치와 상관없이 [만들기] 보임) -> [만들기] -> 고정 샘플 브리핑을 바로 그림
Success outcome: 실제 모드와 같은 카드, 머리 오른쪽은 "샘플 브리핑 · 바깥 호출 없음"
Error paths:
  - 그 범위의 고정 샘플이 없음 -> 특이점 목록 + "이 범위에는 샘플 브리핑이 없습니다" (FD가 샘플 범위를 정함)
```

### F3 처음 켜기와 동의 (P1 관리자 — US4.1, US4.3, Q5 A)

```
Flow: 실제 모드에서 브리핑 켜기
Persona: P1 관리자
Trigger: 설정 > 브리핑(바깥 모델) > [스위치] 켬
Steps:
  1. 스위치 켬 -> 동의 기록이 없거나 다시 물을 조건이면 동의 모달
  2. 동의 모달 -> [동의하고 켜기] -> 동의 기록 저장, 스위치 켜짐, 초점은 스위치로
  3. [저장] -> 설정 저장 (프로필 이름·리전·모델·횟수 상한)
Success outcome: 브리핑 카드에 [만들기]가 보임
Error paths:
  - [취소] 또는 Esc -> 스위치 꺼진 채, 초점은 스위치로
  - 프로필 이름에 키처럼 보이는 값 -> 저장 거절, 입력란 아래 이유 (secret-guard 방향)
  - 프로필로 계정을 확인 못함 -> 동의 모달의 계정 칸에 "확인 못함 — 프로필을 확인하세요" (동의는 막지 않음, FD가 확인)
```

### F4 특이점에서 상세로 (P5 감사 담당 — US1.1, US1.4, US6.5)

```
Flow: 근거 따라가기
Persona: P5 감사 담당
Trigger: 브리핑 문장의 [근거] 펼침 또는 특이점 목록의 줄
Steps:
  1. [근거] (Enter/Space) -> 근거 사실 표가 펼쳐짐, aria-expanded=true
  2. "인텐트 상세 보기 >" -> 대상 상세 화면의 해당 탭
Success outcome: 근거 값과 같은 숫자가 상세 화면에 보임
Error paths:
  - 대상이 지금 스냅샷에 없음(출처 제거) -> 링크 대신 "지금은 볼 수 없는 대상" 글자
```

### 1.5 생성 요청의 검사 순서 (스토리 검토 R-06 — FD가 최종 확인)

1. 샘플 모드인가 → 고정 샘플을 돌려준다(바깥 호출 없음).
2. 실제 모드에서 꺼져 있는가 → 특이점 목록만 보인다([만들기] 없음).
3. 같은 키의 캐시가 있는가 → 결과를 돌려준다(호출 없음, 횟수에 세지 않음).
4. 동의가 유효한가 → 아니면 "설정에서 다시 동의해 주세요"와 설정 링크.
5. 기간당 횟수 상한에 닿았는가 → 막고 안내한다(세지 않음).
6. 사실 묶음의 입력 토큰이 상한을 넘는가 → 막고 안내한다(세지 않음).
7. 미리보기 모달 → [보내기]일 때만 8로 간다.
8. Bedrock 호출 → 보낸 호출은 결과와 상관없이 1회로 센다(AC4.4.3).

- 같은 키로 동시에 온 요청은 3~8을 한 번만 지나고 결과를 나눠 받는다(AC3.4.4). 미리보기 모달은 처음 누른 탭에만 뜬다. 다른 탭의 카드는 Spinner로 같은 결과를 기다린다.
  - 변경(2026-11-17, U36 기능 설계 검토 Minor 6): 한 탭이 이미 [보내기]를 눌렀으면, 다른 탭의 미리보기는 `running`이라 모달 없이 Spinner다. 두 탭이 모두 아직 보내지 않았으면 두 탭 모두 모달을 볼 수 있고, 뒤에 보낸 쪽은 같은 작업에 합류한다(세는 것은 1회). 근거는 `construction/u36-briefing-controls/functional-design/rules.md` BR364.1이다.
- 캐시에는 가명 상태의 응답을 저장하고, 화면에 보낼 때 서버가 실명으로 되돌린다(AC2.3.4).

## 2. 부품

## BriefingCard

| Field | Value |
|---|---|
| Component | BriefingCard |
| Description | 한 범위(스페이스·인텐트·조직)의 브리핑 또는, 꺼져 있을 때 그 범위의 특이점 목록을 보이는 카드 |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| off | 특이점 목록 + 켜는 방법 링크 한 줄(SG-43) | 실제 모드 + 스위치 꺼짐 |
| ready | 특이점 목록 + [만들기] 주 버튼 | 켜짐 또는 샘플 모드, 브리핑 없음 |
| loading | 카드 안 Spinner, [만들기] 꺼짐, 특이점 목록 유지 | [보내기] 뒤 또는 같은 키 진행 중 |
| default | 다섯 항목 + 근거 펼침 + 버린 문장 줄 | 결과 받음 |
| stale-data | default + "데이터가 바뀌었습니다" + [다시 만들기] 켜짐 | 사실 묶음 해시가 그 브리핑과 다름 |
| partial | 남은 안건만 + 버린 수 | 버린 뒤 안건 3개 미만 또는 요약 빠짐 |
| failed-all | "만들지 못함 — 버린 문장 N개" + 특이점 목록 + [다시 만들기] 켜짐 | 모든 문장 버림 |
| error | 카드 안 error Alert(실패 다섯) 또는 warning Alert(상한 둘) + 특이점 목록 | 결과 코드 |
| empty | "✓ 이 범위에는 지금 특이점이 없습니다" | 특이점 0건(꺼짐·ready) |
| focus | 버튼·근거 펼침·링크에 Cloudscape 포커스 테두리 | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| scope | object (`{ kind: 'space' \| 'intent' \| 'org', key }`) | yes | — | 브리핑 범위 |
| mode | string (`'demo' \| 'real'`) | yes | — | 샘플 모드면 동의·미리보기 없이 고정 샘플 |
| enabled | boolean | yes | false | 실제 모드의 브리핑 스위치 |
| headingLevel | number | no | 2 | 카드 머리 수준(대시보드 조직 브리핑을 펼칠 때 3). 변경(2026-11-19, U44 코드 생성, 요청자 A): 조직 카드도 2다. 대시보드에서 조직 줄 위의 머리는 h1뿐이라 3이면 axe heading-order 위반이 난다. 근거는 U44 `rules.md` BR447.1 change 줄이다 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | 머리 오른쪽의 생성 정보(시각·모델·비용)가 제목 아래 줄로 내려간다. [다시 만들기]는 머리 오른쪽에 남는다. 변경(2026-11-17, U36 기능 설계 검토 Major 3): 생성 정보와 [다시 만들기]는 Header actions에 함께 있다. 그래서 좁은 폭에서는 둘이 함께 제목 아래 줄로 내려가고, [다시 만들기]가 그 줄의 오른쪽 끝이다. 근거는 U36 `rules.md` BR369.1이다 |
| 1024~1599px | 목업 그대로, 근거 표는 카드 폭 안에서 줄바꿈 |
| 1600px 이상 | 본문 최대 1440px 안에서 목업 그대로 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `Container` 의 `region`, 머리 `h2`(조직 펼침은 `h3`)를 `aria-labelledby`. 변경(2026-11-19, U44 코드 생성, 요청자 A): 조직 펼침도 `h2`다(위 headingLevel 줄) |
| Keyboard interaction | Tab으로 [만들기]/[다시 만들기] → 문장별 [근거] → 근거 안 링크 순서. Enter/Space로 펼침 |
| Label / aria-label | [근거] 버튼 이름에 문장 번호를 붙인다("근거 — 안건 1"). 꺼진 [다시 만들기]는 `aria-disabled`와 툴팁 문장을 `aria-describedby`로 |
| Contrast ratio | WCAG AA (4.5:1 글자, 3:1 부품), "AI 생성" 엷은 배지 4.5:1 |
| Screen reader | 결과·실패·버린 수를 `aria-live="polite"`로 한 번 알린다 |
| Focus management | [보내기] 뒤 초점은 카드 머리로, 결과가 오면 그대로 둔다(초점을 빼앗지 않음) |

### Usage Example

```
<BriefingCard scope={{ kind: 'space', key: spaceKey }} mode={mode} enabled={briefingEnabled} />
```

---

## AnomalyList

| Field | Value |
|---|---|
| Component | AnomalyList |
| Description | 규칙으로 찾은 특이점 목록. 브리핑 카드 안과, 꺼진 상태의 카드 자리에 쓴다 |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 줄마다 심각도 배지 → 종류 → 대상 → 근거 값 → 링크 | 특이점 1건 이상 |
| loading | Skeleton 3줄 | 요청 중 |
| empty | "✓ 특이점 없음" | 0건 |
| error | 목록 자리 오류 문구 + [다시 시도] | 요청 실패 |
| partial | 맨 위 "일부 출처를 읽지 못함 — 읽기 문제 보기 >" | 읽지 못한 출처 있음 |
| stale | 해당 줄에 "오래됨 · 기준 시각" 엷은 배지 | 오래된 출처의 특이점 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| scope | object | yes | — | 범위 |
| limit | number | no | — | 최대 줄 수(팀 상황 카드는 1) |
| showEnableLink | boolean | no | false | 꺼진 상태의 켜는 방법 링크 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | 근거 값이 대상 아래 줄로 내려간다 |
| 1024px 이상 | 한 줄 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 목록 `ul`/`li`. 줄 전체가 링크가 아니라 대상 이름이 링크다 |
| Keyboard interaction | Tab으로 줄의 링크를 차례로 지난다 |
| Label / aria-label | 심각도는 배지 글자로도 보인다("높음"). 색만으로 구분하지 않음 |
| Contrast ratio | 배지 4.5:1 |
| Screen reader | 목록 머리에 개수 "(5)" |
| Focus management | 해당 없음 |

---

## ConsentModal

| Field | Value |
|---|---|
| Component | ConsentModal |
| Description | 실제 모드에서 브리핑을 처음 켤 때 보내는 것·받는 곳·남는 것을 알리고 동의를 받는 모달 |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| default | 표 네 줄 + [취소] / [동의하고 켜기] | 스위치 켬 + 동의 필요 |
| loading | 계정 확인 중, 계정 칸 Spinner, [동의하고 켜기]는 켜져 있음 | 열릴 때 |
| error | 계정 칸 "확인 못함 — 프로필을 확인하세요" | 계정 확인 실패 |
| focus | 열리면 모달 제목에 초점 | 열림 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| profile | string | yes | — | 프로필 이름 |
| region | string | yes | — | 리전 |
| model | string | yes | `global.anthropic.claude-opus-5-5` | 모델 ID |
| onAccept / onCancel | function | yes | — | 결과 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | Cloudscape `Modal size="medium"`, 표가 두 줄로 줄바꿈 |
| 1024px 이상 | `Modal size="medium"` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `dialog` (Cloudscape `Modal`) |
| Keyboard interaction | 초점이 모달 안에 갇힘, Esc = 취소, Tab으로 [취소] → [동의하고 켜기] |
| Label / aria-label | 제목 "브리핑을 켜기 전에 확인해 주세요" |
| Contrast ratio | WCAG AA |
| Screen reader | 열릴 때 제목과 첫 문장을 읽음 |
| Focus management | 닫히면 초점이 스위치로 돌아감 |

---

## PreviewModal

| Field | Value |
|---|---|
| Component | PreviewModal |
| Description | 실제 모드에서 보내기 직전에 보낼 사실 묶음을 그대로 보이는 모달 |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| default | 요약 표 + "보낼 내용 전체(JSON)" 접힌 펼침 + 생성 횟수 + [취소] / [보내기] | 검사 1~6 통과 |
| loading | 사실 묶음을 만드는 동안 Spinner, [보내기] 꺼짐 | 열릴 때 |
| expanded | JSON이 고정폭 글자로 보임(스크롤) | 펼침 |
| error | "보낼 내용을 만들지 못했습니다" + [닫기] | 묶음 생성 실패 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| scope | object | yes | — | 범위 |
| pack | object | yes | — | 서버가 만든 사실 묶음(해시 포함) |
| usage | object (`{ used, limit }`) | yes | — | 이번 기간 생성 횟수 |
| onSend / onCancel | function | yes | — | 결과 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | `Modal size="large"`, JSON 영역 높이 제한 + 스크롤 |
| 1024px 이상 | `Modal size="large"` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `dialog` |
| Keyboard interaction | 초점 갇힘, Esc = 취소, 펼침은 Enter/Space |
| Label / aria-label | 제목 "보낼 내용 확인 — [범위 이름]" |
| Contrast ratio | WCAG AA, JSON 글자도 4.5:1 |
| Screen reader | 요약 문장("사실 42개를 … 보냅니다")을 먼저 읽음 |
| Focus management | 열리면 제목, [보내기] 뒤 카드 머리로, [취소] 뒤 [만들기]로 |

---

## SpaceStatusCards

| Field | Value |
|---|---|
| Component | SpaceStatusCards |
| Description | 대시보드 맨 아래 "팀 상황" 줄. 스페이스마다 진행 중·완료·막힘 수와 가장 심각한 특이점 1개 |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 카드 그리드 | 스페이스 1개 이상 |
| loading | 카드 모양 Skeleton 3개 | 요청 중 |
| empty | 빈 상태 부품("등록된 팀이 없습니다" + 설정 링크) | 스페이스 0개 |
| error | 줄 전체 오류 문구 + [다시 시도] | 요청 실패 |
| stale | 카드 머리에 오래됨 배지 | 오래된 출처의 스페이스 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| (없음) | — | — | — | 조직 전체 범위의 스페이스를 서버 순서대로 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | 한 줄에 2개 |
| 1024~1599px | 한 줄에 3개 |
| 1600px 이상 | 한 줄에 4개(본문 1440px 안) |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Cloudscape `Cards`(목록), 카드 머리가 링크 |
| Keyboard interaction | Tab으로 카드 머리 링크 → 특이점 링크 |
| Label / aria-label | 숫자에 글자 라벨("진행 2")을 붙여 숫자만 읽히지 않게 |
| Contrast ratio | 배지 4.5:1 |
| Screen reader | 줄 머리 "팀 상황 (N)" |
| Focus management | 해당 없음 |

---

## TableViewToggle

| Field | Value |
|---|---|
| Component | TableViewToggle |
| Description | 차트와 표를 같은 자리에서 바꾸는 "표로 보기" ↔ "차트로 보기" 버튼(Q4 A, SG-36) |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| default | "표로 보기"(차트가 보임) | 처음 |
| pressed | "차트로 보기"(표가 보임) | 누름 |
| focus | 포커스 테두리 | Tab |
| disabled | 데이터가 없어 둘 다 빈 상태일 때 숨김 | 빈 데이터 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| showTable | boolean | yes | false | 지금 표를 보이는지 |
| onToggle | function | yes | — | 바꿈 |
| controls | string | yes | — | 바뀌는 영역의 id(`aria-controls`) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 모든 폭 | 컨테이너 머리 오른쪽(`Header actions`) |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `button`, `aria-pressed`, `aria-controls` |
| Keyboard interaction | Enter/Space |
| Label / aria-label | 글자 그대로("표로 보기"/"차트로 보기") |
| Contrast ratio | 링크 색 기본 |
| Screen reader | 바뀐 뒤 영역 이름을 `aria-live="polite"`로 한 번 |
| Focus management | 바꾼 뒤에도 초점은 버튼에 남음 |

---

## TopBarFold

| Field | Value |
|---|---|
| Component | TopBarFold |
| Description | 1024px 미만에서 데이터 모드 스위치·읽기 문제 표시를 설정 메뉴로 접는 상단 표시줄 규칙(Q3 A, SG-15) |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| wide | 모든 항목이 한 줄 | 폭 1024px 이상 |
| folded | "샘플" 글자 + (i), "설정 (N)" 개수 칩, 메뉴 안에 스위치·읽기 문제 | 폭 1024px 미만 |
| menu-open | 설정 메뉴 펼침 | [설정] |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| (폭 감지) | — | — | — | CSS 미디어 쿼리 또는 Cloudscape 폭 감지(FD) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | folded, 어느 폭에서도 한 줄 |
| 1024px 이상 | wide |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `banner` 안의 `ButtonDropdown`(설정 메뉴) |
| Keyboard interaction | 메뉴는 화살표로 이동, Enter로 선택, Esc로 닫음 |
| Label / aria-label | 접힌 "설정 (2)"의 이름은 "설정, 읽지 못한 기록 2건" |
| Contrast ratio | 개수 칩 4.5:1 |
| Screen reader | 폭이 바뀌어도 같은 기능이 같은 이름으로 남음 |
| Focus management | 메뉴를 닫으면 [설정]으로 돌아감 |

---

## SampleNotice

| Field | Value |
|---|---|
| Component | SampleNotice |
| Description | 샘플 모드 안내. "샘플" 옆 정보 아이콘 Popover와 처음 한 번 보이는 닫을 수 있는 Alert(SG-16) |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| first | 본문 맨 위 `Alert type="info" dismissible` | 샘플 모드, 닫은 기록 없음 |
| dismissed | Alert 없음, (i)만 | 닫음 |
| popover | (i)를 누르면 안내 Popover | (i) |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| (없음) | — | — | — | 닫은 기록의 위치는 FD |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 모든 폭 | Alert는 본문 폭, (i)는 상단 표시줄 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Alert `status`, Popover 트리거는 `button` |
| Keyboard interaction | (i)는 Enter로 열고 Esc로 닫음, Alert 닫기 버튼은 Tab으로 닿음 |
| Label / aria-label | (i) 이름 "샘플 모드 안내" |
| Contrast ratio | WCAG AA |
| Screen reader | Alert는 처음 한 번만 읽힘 |
| Focus management | Alert를 닫으면 초점은 본문 제목(h1)으로 |

---

## StageStrip

| Field | Value |
|---|---|
| Component | StageStrip |
| Description | 인텐트 상세 머리의 가로 단계 띠. 페이즈 5개를 색 점 + 이름 + 상태 아이콘으로 한 줄에(SG-24) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 다섯 페이즈, 상태 ✓ / — / ● / 없음 | 상세 열림 |
| missing-phase | 계획에 없는 페이즈는 "—"(건너뜀) | 범위 `classic` 등 |
| loading | Skeleton 한 줄 | 요청 중 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| phases | array | yes | — | 페이즈별 상태 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 1024px 미만 | 이름을 줄이지 않고 줄바꿈 허용(띠가 두 줄이 될 수 있음) |
| 1024px 이상 | 한 줄 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 목록 `ol` (순서 있음) |
| Keyboard interaction | 상호작용 없음 |
| Label / aria-label | 줄마다 "인셉션 — 진행 중"처럼 상태를 글자로 |
| Contrast ratio | 점은 그래픽 3:1 |
| Screen reader | 상태 아이콘은 `aria-hidden`, 상태 글자를 읽음 |
| Focus management | 해당 없음 |

---

## GlossaryPopover

| Field | Value |
|---|---|
| Component | GlossaryPopover |
| Description | 지표 이름 옆 (i)를 누르면 용어집의 한 줄 풀이(US11.1) |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| closed | (i)만 | 기본 |
| open | 한 줄 풀이 Popover | (i) |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| termId | string | yes | — | 용어집 id(사실 묶음과 같은 id, US11.2) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 모든 폭 | Cloudscape `Popover`가 자리를 정함 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 트리거 `button`, 내용 `dialog`(Cloudscape Popover) |
| Keyboard interaction | Enter로 열고 Esc로 닫음 |
| Label / aria-label | "[용어] 풀이" |
| Contrast ratio | WCAG AA |
| Screen reader | 열리면 풀이를 읽음 |
| Focus management | 닫으면 (i)로 돌아감 |

## 3. 바뀌는 기존 부품의 동작 (요약)

| 부품 | 바뀌는 동작 | 근거 |
|---|---|---|
| HeroMetricCard·Sparkline | 점은 마지막만, 호버·키보드 포커스 때 나머지 점과 값 툴팁 | SG-18, AC6.2.2 |
| DeltaChip | 1000% 이상·직전 값 기준 미만은 "크게 늘어남/줄어듦", 정확한 값은 툴팁(Enter로도 열림) | SG-21, AC6.2.5 |
| 내보내기 | 버튼 4개 → `ButtonDropdown` "내보내기", 항목 순서 PDF·PNG·Markdown·CSV | SG-35 |
| 의사결정 그래프 | SegmentedControl → TableViewToggle, 겹치는 단계 라벨은 숨기고 포커스·호버 툴팁 | SG-33·36 |
| 히어로 "표로 보기" | 펼침 → TableViewToggle(4카드 자리가 표로 바뀜) | SG-30·36 |
| 간트 | 펼침 단추를 Cloudscape 확장 아이콘으로 | SG-34 |
| 설정 저장 | 컨테이너마다 저장 하나, 오른쪽 아래 | SG-37 |

## Assumptions & Open Questions

- [assumption] 1.5의 검사 순서와 "캐시에는 가명 상태로 저장" 규칙은 이 단계의 설계안이다(스토리 검토 R-06). Functional Design이 서버 규칙으로 확정한다.
- [assumption] 같은 키의 동시 요청에서 미리보기 모달은 처음 누른 탭에만 뜬다. 다른 탭은 진행을 기다린다(AC3.4.4). (U36에서 구체화, 1.5의 변경 줄)
- [open — Functional Design] 샘플 브리핑이 있는 범위(모든 데모 스페이스·인텐트인지 일부인지), 폭 감지 방식, SampleNotice를 닫은 기록의 위치, 실패 코드 이름.
