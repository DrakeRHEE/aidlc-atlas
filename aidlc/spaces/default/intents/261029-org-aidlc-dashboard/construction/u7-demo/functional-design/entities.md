# 엔터티 — U7 시연

> 입력: `inception/domain-design/components.md`(DemoGuide, DemoDataset, WebUI), `inception/contract-design/contract-summary.md`(C8 `/demo/featured`, C9, C13), `inception/refined-mockups/mockups.md`(시연 가이드 패널 장면 표, 상단 막대, 역할 선택), U1 `functional-design/rules.md`(데모 출처, 이 저장소 자신의 기록), 이 단계의 `functional-design-questions.md`(Q1 B, Q2 A, Q3 A + '샘플' 표기 요청).
>
> 아래 YAML이 기준이다. 저장하는 엔터티는 없다. 장면 목록은 화면 안의 고정 데이터, 대표 대상은 저장소의 `demo/demo-guide.json`(샘플 모드) 또는 스냅샷에서 고른 값(실제 모드), 역할은 이 브라우저의 저장소(localStorage)에 둔다.

```yaml
entities:
  - name: SampleWorkspace
    owner: DemoDataset
    description: 저장소 안의 샘플 워크스페이스 하나 (demo/workspaces/<이름>). 실제 기록과 같은 형식, 지어낸 값
    attributes:
      - { name: folder, type: string, required: true, allowed: [insights, orders, sandbox, billing], description: "billing은 이 단계에서 더함 (Q1 B)" }
      - { name: remote, type: string, required: false, description: "atlas-workspace.json의 remote(https://github.com/demo-*/…). 없으면 미분류" }
      - { name: harnessDirs, type: "string[]", required: true, description: "orders: .claude, billing: .kiro, 그 밖 없음" }
      - { name: intents, type: "SampleIntent[]", required: true }

  - name: SampleIntent
    owner: DemoDataset
    description: 샘플 인텐트 하나. 감사 기록은 시드 고정 생성기(scripts/make-demo-audit.mjs)의 DEMO_INTENTS가 만든다
    attributes:
      - { name: dirName, type: string, required: true }
      - { name: scope, type: string, required: true }
      - { name: costs, type: boolean, required: true, description: "Claude Code만 true (Kiro는 비용 기록 없음)" }

  - name: DemoGuideConfig
    owner: DemoDataset
    description: 샘플 모드의 대표 대상 (demo/demo-guide.json, Q2 A)
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: featuredProjectKey, type: string, required: true, description: "장면 2의 '데모 첫 프로젝트'" }
      - { name: featuredIntentKey, type: string, required: true, description: "장면 3·4·6의 '대표 인텐트'" }

  - name: FeaturedTargets
    owner: DemoGuide
    description: 지금 데이터 모드에서 장면이 가리킬 대상 (C8 /demo/featured)
    attributes:
      - { name: mode, type: enum, required: true, allowed: [demo, real] }
      - { name: featuredProjectKey, type: string, required: false, description: "null = 보여줄 데이터 없음" }
      - { name: featuredIntentKey, type: string, required: false }
      - { name: basis, type: enum, required: true, allowed: [config, auto, none], description: "config = demo-guide.json, auto = 실제 모드 자동 고르기 (BR55.2), none = 고를 것 없음" }

  - name: Scene
    owner: DemoGuide
    description: 시연 장면 하나 (화면 안 고정 데이터, mockups 장면 표)
    attributes:
      - { name: number, type: integer, required: true, min: 1, max: 8 }
      - { name: act, type: enum, required: true, allowed: [trace, outcome, governance], description: "추적 1~3, 성과 4~6, 거버넌스 7~8" }
      - { name: route, type: string, required: true, description: "이동할 화면 경로 틀(예: /intents/:featuredIntentKey)" }
      - { name: needs, type: enum, required: true, allowed: [none, project, intent], description: "대표 대상이 필요한지" }
      - { name: highlight, type: string, required: true, description: "강조할 요소의 CSS 선택자 — 다른 단위 화면에 이미 있는 data-testid·data-* 속성만 (functional-spec 5절)" }
      - { name: highlightLabelKey, type: string, required: true, description: "낭독용 '강조됨: <이름>' 문구 키" }
      - { name: titleKey, type: string, required: true }
      - { name: notesKey, type: string, required: true, description: "발표 메모 문구 키 (ko·en)" }

  - name: GuideState
    owner: DemoGuide
    description: 화면 안의 시연 진행 상태 (메모리만, 새로 고침하면 사라짐)
    attributes:
      - { name: open, type: boolean, required: true }
      - { name: sceneIndex, type: integer, required: true, min: 0, max: 7 }

  - name: Role
    owner: WebUI
    description: 청중 역할 (FR15.1, Q3 A). 권한을 바꾸지 않는다
    attributes:
      - { name: id, type: enum, required: true, allowed: [none, executive, team-lead, adoption, auditor, developer] }
      - { name: home, type: string, required: true, description: "BR57.1 표" }
```

## 엔터티 요약

| 엔터티 | 무엇 | 어디에 |
|---|---|---|
| SampleWorkspace / SampleIntent | 샘플 워크스페이스 넷(billing 더함)과 인텐트 | `demo/workspaces/**`, 생성기 `scripts/make-demo-audit.mjs` |
| DemoGuideConfig | 샘플 모드 대표 프로젝트·인텐트 | `demo/demo-guide.json` |
| FeaturedTargets | 지금 모드의 대표 대상 | `GET /demo/featured`(요청 때) |
| Scene / GuideState | 장면 8개와 진행 위치 | 화면 고정 데이터 / 메모리 |
| Role | 청중 역할과 첫 화면 | 이 브라우저 localStorage |

## Assumptions & Open Questions

None.
