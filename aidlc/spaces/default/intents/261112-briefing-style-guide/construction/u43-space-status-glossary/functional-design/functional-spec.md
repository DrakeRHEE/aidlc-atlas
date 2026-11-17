# 기능 명세 — U43 u43-space-status-glossary

> 입력:
> - `functional-design-questions.md`(Q1~Q3 모두 A), `entities.md`, `rules.md`(BR431~BR439)
> - `inception/units-generation/unit-of-work.md`(U43 정의), `unit-of-work-story-map.md`
> - `inception/user-stories/stories.md`: 이 단위가 구현하는 스토리 **US10.1, US11.1, US11.2**
> - `inception/requirements-analysis/requirements.md`: FR10.1, FR11.1, FR11.2, NFR3·NFR4·NFR5·NFR8
> - `inception/domain-design/components.md`: AnomalyDetector, BriefingScreens, Glossary, visual-kit, FactPackBuilder
> - `inception/contract-design/contract-summary.md`: C49·C50·C55·C59·C61·C62
> - 지금 코드
>   - `src/server/u11-briefing/anomalies/`
>   - `src/server/u11-briefing/briefing/fact-pack.ts`
>   - `src/web/u3-hierarchy-people/{Dashboard.tsx,slots.tsx}`
>   - `src/web/u11-briefing/`
>   - `src/web/u8-reports-analytics/HeroSlot.tsx`
>   - `src/web/app-shell/visual/`
>
> 이 문서는 흐름과 상태의 기준이다. 데이터 모양은 `entities.md`, 판정은 `rules.md`가 기준이다.

## 1. 범위와 경계

| 구성 요소 | 이 단위가 하는 일 | 근거 |
|---|---|---|
| AnomalyDetector(변경) | 팀 상황 계산: 수 셋, 첫 특이점, 오래됨, 순서. 새 라우트 GET `/api/v1/anomalies/spaces` | BR431~BR435, BR439 |
| Glossary(새, `src/shared/glossary/`) | 용어 여섯의 ko·en 한 줄, 표지 상수 | BR436 |
| visual-kit(변경) | GlossaryPopover(단추는 진입, 풀이는 지연 청크), HeroMetricCard·MetricCard 라벨 옆 자리 | BR437, C61 |
| FactPackBuilder(변경) | 사실 `termId`, 묶음 판 3 | BR438.1·438.2 |
| BriefingService·BriefingCard(변경) | 근거 줄 `termId`, 근거 펼침의 풀이 단추 | BR438.3 |
| BriefingScreens(변경) | SpaceStatusCards, `dashboard.team-status` 등록 | BR435, BR439 |
| web-u3(변경) | SLOT_OWNERS에 자리 한 줄, 대시보드 맨 아래 자리 | C59 |
| web-u8·web-u10(변경) | 히어로 라벨 넷, 인텐트 상세 지렛대 칸 라벨, 감사 가능성 제목에 펼침. 히어로 지렛대 줄에는 두지 않음 | BR437.2 |
| check-bundle(변경) | 진입 금지 문자열에 용어집 표지 | BR436.3 |

**경계 밖**
- 대시보드 자리 순서는 U39다.
- 조직 브리핑 줄은 U44다.
- 특이점 계산 규칙은 U32이고, 이 단위는 바꾸지 않는다.
- 히어로 카드의 숫자·높이 규칙은 U38이고, 이 단위는 그대로 둔다.

## 2. 수용 기준 읽기

| AC | 이 단위의 판정 |
|---|---|
| AC10.1.1 | 샘플 모드(스페이스 둘 이상)에서 스페이스마다 진행 중·완료·막힘 수와 첫 특이점. 수는 상태 묶음과 특이점 규칙 그대로다(BR431·BR432·BR433) |
| AC10.1.2 | 카드 머리 링크 → `/spaces/{spaceKey}`. 팀 상세가 특이점 목록과 브리핑을 보인다(BR435.1) |
| AC10.1.3 | 특이점 0건이면 '눈에 띄는 특이점이 없습니다'(BR435.2) |
| AC10.1.4 | U32 정렬 그대로 첫째(BR433.1) |
| AC11.1.1 | 여섯 용어 옆 펼침 단추, 열면 한 줄(BR436.1, BR437) |
| AC11.1.2 | 풀이는 용어집 표 한 곳에서만 온다(BR436.2) |
| AC11.1.3 | 히어로 라벨 줄 안의 단추이고 풀이는 펼침 안에만 있다. 두 줄 제한 그대로(BR437.2) |
| AC11.2.1 | 사실에 termId, 근거 펼침에 같은 풀이(BR438.1·438.3) |
| AC11.2.2 | 없는 id는 빠지고, 대응 표 ⊂ 용어집 시험이 드러낸다(BR438.2) |

## 3. 흐름

### 3.1 팀 상황 (GET /api/v1/anomalies/spaces)

1. 안정 스냅샷 헬퍼(C58)로 스냅샷 하나를 잡는다.
2. U32 특이점 서비스의 조직 특이점 목록과 범위 색인(스페이스 버킷)을 쓴다. 이미 메모에 있으면 다시 계산하지 않는다.
3. 디렉터리의 인텐트 목록으로 스페이스마다 진행 중·완료 수를 센다(BR432.1).
4. 스페이스마다 막힘 수(BR431.1), 첫 특이점(BR433.1), 오래됨(BR435.3)을 정한다.
5. 모든 스페이스를 BR434.1 순서로 늘어놓아 돌려준다. `no-store`다.

### 3.2 화면

1. 대시보드가 `dashboard.team-status` 자리를 그린다. u11-briefing의 문 파일이 `LazyPlace`로 SpaceStatusCards를 불러온다(지연 청크 `anomalies`).
2. 카드는 `useResource`로 3.1을 부른다. 불러오는 중이면 한 줄, 실패하면 [다시 시도]다(BR435.4).
3. 응답 순서대로 카드를 그린다. 이름 링크, 수 셋, 특이점 한 줄 또는 빈 문구, 오래됨 줄이다.

### 3.3 풀이 펼침

1. 지표 이름 옆 단추(진입)를 누른다.
2. 처음 열 때 지연 청크 `glossary`에서 표를 불러와 그 termId의 한 줄을 보인다(BR437.1). 두 번째부터는 기억한 표를 쓴다.
3. 브리핑 근거 펼침도 같은 단추를 쓴다(BR438.3).

### 3.4 사실 묶음

1. U33·U34 순서대로 사실을 만든다.
2. 사실의 출처가 대응 표에 있으면 `termId`를 싣는다. 용어집에 없는 id는 뺀다(BR438.1·438.2).
3. 판 3으로 해시한다.

## 4. 상태

### 4.1 카드 영역

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Failed: 요청 실패
  Loading --> Empty: 스페이스 0
  Loading --> Cards: 스페이스 1 이상
  Failed --> Loading: 다시 시도
  Cards --> Loading: 다시 읽기(스냅샷 바뀜)
  Empty --> [*]
```

<!-- Text fallback: 카드 영역은 불러오는 중에서 시작한다. 요청이 실패하면 실패이고 다시 시도로 불러오는 중으로 돌아간다. 스페이스가 없으면 그리지 않는다. 하나 이상이면 카드들을 그리고, 다시 읽기로 스냅샷이 바뀌면 다시 불러온다. -->

### 4.2 카드 한 장

| 상태 | 조건 | 보이는 것 |
|---|---|---|
| 특이점 있음 | top ≠ null | 배지 + 종류 + 대상 |
| 특이점 없음 | top = null | 긍정 빈 문구 |
| 오래됨 | stale | 위에 더해 small 한 줄 |

### 4.3 풀이 펼침

| 상태 | 보이는 것 |
|---|---|
| 닫힘 | 단추만 |
| 처음 여는 중 | '불러오는 중' |
| 열림 | 한 줄 풀이 |
| 불러오기 실패 | 실패 문구 + [다시 시도] |

## 5. ER 그림 (`entities.md`에서 옮김)

```mermaid
erDiagram
  SpaceStatus |o--o| Anomaly : "top"
  GlossaryTerm |o--o{ Fact : "termId"
  GlossaryTerm |o--o{ BriefingEvidence : "termId"
```

<!-- Text fallback: 팀 상황 한 줄은 가장 심각한 특이점 하나를 가리키거나 없다. 용어 하나는 여러 사실과 여러 근거 줄에 termId로 걸린다. -->

## 6. 계약에 더하는 것

| 계약 | 더하는 것 | 모양을 깨는가 |
|---|---|---|
| C49 | 새 경로 그대로. `counts.blocked`의 정의는 BR431.1 | 아니오(새 경로) |
| C50 | `BriefingEvidence.termId?` | 아니오(선택 필드) |
| C55 | `Fact.termId?`, `schemaVersion` 3 | 아니오(선택 필드). 옛 캐시는 키가 달라 적중하지 않음 |
| C59 | `dashboard.team-status` 등록 | 아니오 |
| C61 | GlossaryPopover `{ termId }`, HeroMetricCard·MetricCard 라벨 옆 자리(선택) | 아니오 |
| C62 | 용어 여섯 | 아니오 |

## Assumptions & Open Questions

- [assumption] 완료 수에 `archived`는 넣지 않는다(BR432.1). 팀 상세의 상태 묶음과 같게 하려는 것이다. 다르게 보이면 NFR 설계가 팀 상세 API와 대조해 맞춘다.
- [assumption] 카드의 특이점 줄은 링크가 아니다. 카드 머리 링크 하나로 팀 상세에 간다. 링크 둘이면 키보드 순서가 길어진다.
- [assumption] 풀이 글자는 지금 화면 뜻 문구에서 옮겨 다듬은 것이다. 값의 계산과 맞는지는 코드 생성 시험이 아니라 요청자 확인으로 본다. 그래서 Build and Test의 캡처 점검 목록에 둔다.
- [open — NFR 설계] 다섯 가지를 정한다.
  - 진입 몫(뒤 단위 몫 표 U43 +400B)
  - `glossary` 청크 한도
  - 팀 상황 응답 시간(U32 cold·warm 한도를 따름)
  - 스페이스 수가 많을 때의 응답 크기
  - 히어로 라벨 옆 단추가 높이 고정 틀(U38)을 지키는지 확인하는 방법
