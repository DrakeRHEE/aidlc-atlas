# 엔티티 — U9 요구사항 추적

> 입력: `inception/units-generation/unit-of-work.md`(U9), `inception/domain-design/components.md`(RecordReader의 TraceRecordFile·VerificationMatrixRow·ReadIssue, TraceIndex의 TraceChain·TraceNode·CoverageGauge·TraceListRow, TraceScreens의 TreeExpansionState), `inception/contract-design/contract-summary.md`(C15~C18), `inception/requirements-analysis/requirements.md`(FR1.1~FR1.9), 이 단계의 `functional-design-questions.md`(Q1 A: 샘플 인텐트 셋, Q2 A: 상세 NFR 아래는 파일과 판정만), 실제 기록 모양(지난 인텐트 `261029-org-aidlc-dashboard`의 traceability.json 39개, 판정 표 274줄), `src/shared/contracts/records.ts`(StageChecklistItem: mark x·-·?·R·S·공백, mode EXECUTE·SKIP).
>
> U9는 기록을 읽기만 하고 저장하지 않는다. 아래는 RecordReader가 돌려주는 읽기 결과, TraceIndex가 메모리에 만드는 사슬, 화면의 펼침 상태다.

```yaml
entities:
  - name: TraceRecordFile
    description: 단계별 traceability.json 하나의 읽은 내용(C18 files[])
    attributes:
      - { name: relativePath, type: text, required: true, unique: true, constraints: "인텐트 기록 폴더 기준, '/' 구분" }
      - { name: stage, type: text, required: true, constraints: "파일의 stage 값(글자), 없거나 글자가 아니면 폴더 이름" }
      - { name: unit, type: "text | null", required: true, constraints: "construction/<unit>/ 의 폴더 이름, inception 파일은 null" }
      - { name: ids, type: "list<{id, kind, of}>", required: true, constraints: "requirements-analysis 파일만 채움, 그 밖은 빈 목록. id·kind는 글자, of는 글자 또는 없음" }
      - { name: upstreamIds, type: list<text>, required: true }
      - { name: coverage, type: "list<{id, status, target}>", required: true, constraints: "세 값 모두 글자 그대로(잘라내기 전). 글자가 아닌 항목은 빼고 읽기 문제 broken-line 하나" }

  - name: VerificationMatrixRow
    description: build-and-test-summary.md의 "## Target Verification Matrix" 표 한 줄(C18 matrix.rows[])
    attributes:
      - { name: lineNumber, type: integer, required: true, min: 1 }
      - { name: targetId, type: text, required: true }
      - { name: source, type: text, required: true }
      - { name: expected, type: text, required: true }
      - { name: actual, type: text, required: true }
      - { name: evidence, type: text, required: true }
      - { name: owningStage, type: text, required: true }
      - { name: verdict, type: text, required: true, constraints: "글자 그대로. 뜻 판단(Met 등)은 TraceIndex" }
    constraints:
      - 머리 줄의 칸 수(7)와 다른 줄은 행이 되지 않고 읽기 문제 matrix-row-shape(line 포함) 하나

  - name: IntentTraceRecords
    description: readIntentTrace 한 번의 결과(C18)
    attributes:
      - { name: files, type: list<TraceRecordFile>, required: true, constraints: "200개 이하, relativePath 순" }
      - { name: unitFolders, type: list<text>, required: true, constraints: "construction/ 아래 단위 폴더 이름(build-and-test 제외), 이름순 — C18에 더하는 필드" }
      - { name: matrix, type: "{ relativePath: text | null, rows: list<VerificationMatrixRow> }", required: true }
      - { name: issues, type: list<ReadIssue>, required: true }

  - name: ReadIssue
    description: 파일·줄 하나를 읽지 못함(지난 모양)
    attributes:
      - { name: sourceId, type: text, required: true }
      - { name: filePath, type: text, required: true, constraints: "RecordReader는 워크스페이스 기준, TraceIndex 응답은 인텐트 폴더 기준으로 바꿈" }
      - { name: line, type: "integer | null", required: true }
      - { name: reason, type: enum, required: true, allowed: [unreadable-file, unsafe-path, broken-line, too-large, invalid-json, matrix-row-shape, too-many-files] }

  - name: StageState
    description: 다음 단계 기록이 없을 때 그 단계를 어떻게 볼지(TraceIndex가 진행 기록에서 정함)
    attributes:
      - { name: stage, type: text, required: true }
      - { name: state, type: enum, required: true, allowed: [skipped, pending, done] }
    constraints:
      - "체크리스트 줄의 mode가 SKIP이거나 mark가 S면 skipped, 체크리스트는 있는데 그 단계 줄이 없으면 skipped. mark가 공백·-·?·R이면 pending. x 또는 모르는 mark, 또는 진행 기록을 읽지 못하면(체크리스트 비었음) done(FR1.5 — 모르면 끝난 것으로 봄). 그 단위의 그 단계 파일이 있으면 이 판단을 하지 않는다"

  - name: TraceNode
    description: 사슬의 줄 하나(C15 TraceNodeView의 서버 쪽)
    attributes:
      - { name: nodePath, type: text, required: true, unique: true, constraints: "C16 문법, 512자 넘으면 h: + base64url(SHA-256)" }
      - { name: kind, type: enum, required: true, allowed: [fr, sub-fr, story, component, unit, ac, br, nfr, nfr-detail, verdict, file, group] }
      - { name: upstreamId, type: "text | null", required: true, constraints: "200자, 넘으면 자르고 truncated" }
      - { name: label, type: text, required: true, constraints: "500자, 넘으면 자르고 truncated" }
      - { name: status, type: enum, required: true, allowed: [linked, partial, broken, deferred, not-applicable, cannot-judge, in-progress, unknown, unit-not-found, met, not-met, unverified] }
      - { name: statusDetail, type: "text | null", required: true, constraints: "300자. 끊김·건너뜀·진행 중의 단계 이름, 미룸·해당 없음의 target, 알 수 없는 원래 값" }
      - { name: unitName, type: "text | null", required: true }
      - { name: fileKind, type: "enum | null", required: true, allowed: [code, test, other, null] }
      - { name: children, type: list<TraceNode>, required: true }
      - { name: rollup, type: "{numerator, denominator} | null", required: true, constraints: "정의는 BR91.7" }
      - { name: longPath, type: text, required: true, constraints: "해시 전 긴 글자(자식 경로를 만드는 데 씀, 응답에는 없음)" }
      - { name: truncated, type: boolean, required: true, constraints: "label·upstreamId·statusDetail 중 하나라도 잘림" }
    constraints:
      - "응답의 childCount(= children 수)와 nextOffset(자식 200 넘을 때 다음 offset)은 응답 만들 때 계산한다(C15)"
    relationships:
      - { to: TraceNode, cardinality: "1 → 0..n", direction: 부모 → 자식 }

  - name: CoverageGauge
    description: 게이지 하나(C15 FrGauge·NfrGauge)
    attributes:
      - { name: gaugeKind, type: enum, required: true, allowed: [topFr, subFr, nfr] }
      - { name: numerator, type: integer, required: true, min: 0 }
      - { name: denominator, type: integer, required: true, min: 0 }
      - { name: notApplicable, type: integer, required: true, min: 0 }
      - { name: cannotJudge, type: integer, required: false, min: 0, constraints: "FR 게이지만" }
      - { name: inProgress, type: integer, required: false, min: 0, constraints: "FR 게이지만" }
      - { name: broken, type: integer, required: false, min: 0, constraints: "FR 게이지만" }
      - { name: notMet, type: integer, required: false, min: 0, constraints: "NFR만" }
      - { name: unverified, type: integer, required: false, min: 0, constraints: "NFR만" }
      - { name: unknown, type: integer, required: false, min: 0, constraints: "NFR만" }

  - name: TraceChain
    description: 인텐트 하나의 사슬(TraceIndex 캐시 항목)
    attributes:
      - { name: intentKey, type: text, required: true, unique: true }
      - { name: snapshotId, type: text, required: true }
      - { name: hasTrace, type: boolean, required: true, constraints: "읽은 traceability.json이 하나라도 있거나 판정 표 행이 하나라도 있으면 true" }
      - { name: roots, type: list<TraceNode>, required: true }
      - { name: gauges, type: "{ topFr, subFr, nfr: CoverageGauge }", required: true }
      - { name: brokenCount, type: integer, required: true, constraints: "끊긴 고리 수(같은 nodePath는 한 번)" }
      - { name: readIssueCount, type: integer, required: true }
      - { name: unknownValueCount, type: integer, required: true }
      - { name: byPath, type: "map<nodePath, TraceNode>", required: true, constraints: "긴 글자 → h: 형식도 함께 색인" }

  - name: TraceListRow
    description: 메뉴 "추적" 목록 한 줄(C17)
    attributes:
      - { name: intentKey, type: text, required: true, unique: true }
      - { name: label, type: text, required: true }
      - { name: orgName, type: "text | null", required: true }
      - { name: projectName, type: text, required: true }
      - { name: spaceName, type: text, required: true }
      - { name: hasTrace, type: boolean, required: true }
      - { name: completed, type: boolean, required: true }
      - { name: topFr, type: CoverageGauge, required: false }
      - { name: subFr, type: CoverageGauge, required: false }
      - { name: nfrMet, type: CoverageGauge, required: false }
      - { name: brokenCount, type: integer, required: true }

  - name: TreeExpansionState
    description: 화면의 트리 펼침 상태(메모리, 주소에 남지 않음)
    attributes:
      - { name: intentKey, type: text, required: true }
      - { name: expandedPaths, type: set<text>, required: true }
      - { name: shownCounts, type: "map<nodePath, integer>", required: true, constraints: "[더 보기]로 받은 자식 수" }
      - { name: focusedPath, type: "text | null", required: true }
```

## 요약

| 엔티티 | 어디에 | 뜻 |
|---|---|---|
| TraceRecordFile / VerificationMatrixRow / ReadIssue / IntentTraceRecords | RecordReader 결과 | 단계별 추적 기록, 판정 표 줄, 읽기 문제(C18) |
| StageState | TraceIndex 안 | 다음 단계 기록이 없을 때 건너뜀·진행 중·끝남 |
| TraceNode / TraceChain | TraceIndex 캐시 | 사슬 줄과 인텐트 하나의 사슬·게이지 |
| CoverageGauge | 응답(C15·C17) | 상위 FR·하위 FR·NFR 게이지와 상태별 수 |
| TraceListRow | 응답(C17) | 메뉴 "추적" 목록 한 줄 |
| TreeExpansionState | 화면 | 펼친 줄, 더 보기 수, 포커스 |
