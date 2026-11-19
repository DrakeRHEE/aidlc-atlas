# 엔티티 — U44 u44-org-briefing

> 입력: `functional-design-questions.md`(Q1~Q4 모두 A), 계약 C50·C55·C59, 지금 코드(2026-11-19 조사, `functional-spec.md` 3절)
>
> 새 저장 파일은 없다. 조직 범위는 기존 브리핑 엔티티(사실 묶음, 브리핑 키, 캐시 항목, 샘플)에 범위 값 하나를 더한다. 아래는 바뀌거나 새로 생기는 것만 적는다.

```yaml
entities:
  - name: BriefingScope
    description: 브리핑 범위. 기존 space·intent에 org를 더한다(FR2.1).
    attributes:
      - { name: kind, type: enum, required: true, allowed: [org, space, intent] }
      - { name: key, type: string, required: false, constraints: "org면 없음. space·intent면 1자 이상 MAX_KEY_LENGTH 이하" }
      - { name: label, type: string, required: true, constraints: "org면 고정 글자 'organization'. 화면은 언어별 문구('조직 전체' / 'Whole organization')로 바꿔 그린다" }
    constraints:
      - "org 범위는 하나뿐이다. 없는 org는 없으므로 404가 없다"

  - name: BriefingKey
    description: 캐시·작업 키(기존). org 범위의 키 값만 정한다.
    attributes:
      - { name: scopeKind, type: enum, required: true, allowed: [org, space, intent] }
      - { name: scopeKey, type: string, required: true, constraints: "org면 고정 글자 'org'(캐시 형식이 빈 글자를 받지 않음)" }
      - { name: lang, type: enum, required: true, allowed: [ko, en] }
      - { name: packHash, type: string, required: true }
      - { name: modelId, type: string, required: true }
      - { name: promptVersion, type: string, required: true, constraints: "org는 'u44-1', space·intent는 'u34-1' 그대로" }

  - name: OrgFactPack
    description: 조직 범위의 사실 묶음(C55 모양 그대로). 층 셋 — 조직 합계, 조직 특이점, 스페이스 요약(Q1 A). 사람 사실 없음(Q3 A).
    attributes:
      - { name: schemaVersion, type: integer, required: true, default: 3, constraints: "판을 올리지 않는다(Q4 A)" }
      - { name: scope, type: object, required: true, constraints: "{ kind: org, label: 'organization' }" }
      - { name: asOf, type: datetime, required: true, constraints: "기존 규칙(정시로 내림, 오래됨이면 마지막 정상 읽기 시각)" }
      - { name: stale, type: boolean, required: true }
      - { name: staleAsOf, type: datetime, required: false }
      - { name: facts, type: list, required: true, max: 150, references: Fact }
    constraints:
      - "사실 수 150개 이하. 넘치면 마지막 층(스페이스 요약)의 덜 급한 스페이스 묶음부터 통째로 뺀다. 층 1(합계)은 빼지 않는다. 합계 18개 이하, 특이점 묶음 하나 5개 이하라 층 1+2는 118개 이하(BR442.1)"
      - "subject.kind가 person인 사실은 0건. 라벨에 섞인 이름은 '사람 N'이 될 수 있다(BR442.6)"
      - "문자열 필드 허용 목록·길이 상한은 기존 규칙(U34) 그대로"
    relationships:
      - { to: OrgTotalsGroup, cardinality: "1..1" }
      - { to: AnomalyGroup, cardinality: "0..20" }
      - { to: OrgSpaceSummary, cardinality: "0..n" }

  - name: OrgTotalsGroup
    description: 조직 전체 합계 사실 묶음. subject는 { kind: org, label: 'organization' }.
    attributes:
      - { name: inProgress, type: count, required: true, constraints: "intent-status, 기존 스페이스 합계와 같은 source, label 'organization:in-progress'" }
      - { name: complete, type: count, required: true, constraints: "label 'organization:complete'" }
      - { name: elapsedHours, type: number, required: true, constraints: "elapsed, hours" }
      - { name: waitHours, type: number, required: true, constraints: "wait, hours" }
      - { name: decisions, type: list, required: true, constraints: "결정 사실 셋(기존 스페이스 합계와 같은 셋)" }
      - { name: cost, type: cents, required: true, constraints: "조직 비용 합계와 hasUnpriced. 값을 모르면 기존 noInfo 규칙" }
      - { name: traceStates, type: list, required: true, constraints: "추적 상태마다 사실 하나(기존 스페이스 합계와 같은 모양, label 'organization:<state>')" }
      - { name: governanceUnresolved, type: count, required: true }

  - name: OrgSpaceSummary
    description: 스페이스 하나의 요약 사실 묶음. subject는 { kind: space, label }.
    attributes:
      - { name: label, type: string, required: true, constraints: "스페이스 이름(정리 뒤). 같은 이름이 둘 이상이거나 'organization'이면 '<프로젝트 이름>/<스페이스 이름>', 그래도 같으면 키 순서로 '#2'… (BR442.4)" }
      - { name: inProgress, type: count, required: true, constraints: "label '<label>:in-progress'" }
      - { name: complete, type: count, required: true, constraints: "label '<label>:complete'" }
      - { name: blocked, type: count, required: true, constraints: "U43 BR431의 막힘 정의 그대로. 새 source" }
      - { name: waitMaxHours, type: number, required: false, constraints: "진행 중 인텐트 가운데 가장 긴 대기. 진행 중이 없으면 사실을 넣지 않음. 새 source" }
      - { name: cost, type: cents, required: true, constraints: "스페이스 비용 합계(기존 스페이스 합계의 source). 모르면 noInfo" }
    constraints:
      - "스페이스 순서는 U43 팀 상황과 같다(가장 급한 것 먼저, 같으면 키)"
      - "진행 중·완료·막힘 수와 순서는 특이점 문의 spaceStatuses({ asOf })에서 온다. 계산은 자르기 전 특이점 색인 전체, 기준 시각은 층 2와 같은 정시(BR442.3)"

  - name: BriefingSample
    description: 고정 샘플 브리핑(U36, demo/briefing-samples.json). org 범위 두 편을 더한다.
    attributes:
      - { name: kind, type: enum, required: true, allowed: [org, space, intent] }
      - { name: key, type: string, required: true, constraints: "org면 'org'" }
      - { name: lang, type: enum, required: true, allowed: [ko, en] }
      - { name: packHash, type: string, required: true, constraints: "데모 조직 묶음의 해시와 같아야 함" }
    constraints:
      - "샘플은 여섯 편에서 여덟 편이 된다. 버린 문장은 0이다"

  - name: OrgBriefingLine
    description: 대시보드 리드 문장 아래 한 줄(화면 상태, 저장 안 함). 자리 dashboard.org-briefing.
    attributes:
      - { name: state, type: enum, required: true, allowed: [loading, unavailable, hidden, make, generating, summary, summary-dropped, not-made, failed], constraints: "functional-spec.md 6.2절 표와 일대일. unavailable = 조회 실패, hidden = off(실제 모드 꺼짐)와 off+sample(샘플 없음)" }
      - { name: dataChanged, type: boolean, required: true, default: false, constraints: "summary·summary-dropped·not-made일 때만 뜻이 있음. 글자 뒤에 ' · 데이터가 바뀌었습니다'" }
      - { name: expanded, type: boolean, required: true, default: false, constraints: "화면을 열 때마다 접힘" }
    relationships:
      - { to: BriefingScope, cardinality: "1..1", constraints: "늘 org" }
```

## 요약

- **범위:** `org`가 세 번째 범위가 된다. 키가 없는 범위라 API는 `scope=org`로 부르고, 캐시 키에는 고정 글자 `org`를 쓴다.
- **사실 묶음:** 조직 합계, 조직 특이점(20개까지), 스페이스 요약 세 층이다. 150개를 넘으면 덜 급한 스페이스부터 뺀다. 사람 사실은 없다. 묶음 판은 3 그대로다.
- **샘플:** 데모 조직 묶음으로 ko·en 두 편을 더한다.
- **화면:** 대시보드 한 줄은 저장하지 않는 화면 상태다. 펼침은 화면을 열 때마다 접힌 채로 시작한다.
