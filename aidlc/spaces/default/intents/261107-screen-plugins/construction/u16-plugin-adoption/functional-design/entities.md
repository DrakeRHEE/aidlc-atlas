# 엔터티 — U16 플러그인 카탈로그·적용 현황

> 입력: C32·C33·C34(`inception/contract-design/contract-summary.md`), FR4·FR5·FR9, `functional-design-questions.md`(Q1 A·Q2 A), U15가 전달한 `src/shared/contracts/records.ts`(PluginFolderRecord·PluginManifestRecord·HarnessRecord 플러그인 필드), 지금 `src/shared/contracts/plugins.ts`(PluginState·PLUGIN_STATE_INDEX·STATE_CODES·UnknownReason).
>
> 저장 엔터티는 없다(전부 스냅샷 파생 값). 모양의 원본은 계약(C32·C33·C34)이고, 여기서는 판정 값 객체와 파생 규칙만 정의한다.

```yaml
entities:
  - name: AidlcPluginView
    kind: view (C32 /aidlc-plugins)
    source: snapshot.pluginFolders[].plugins[] (U15 PluginManifestRecord + frontmatter targets)
    fields: [name, folderName, pluginDir, sourceLabel, version, description, authorName, dependencies, contributionKeys, pluginType, addedStages, overlayTargets, truncated]
    notes: same-name plugins in different folders are BOTH listed (one view per folder entry)
  - name: AdoptionCell
    kind: value-object (judgement result, src/server/u6-governance/adoption/ - placed outside the rules/** coverage glob per NFR-design review M-2)
    axes:
      state: { enum: [enabled, composed-disabled, not-applied, unknown], note: 'FR5.3 first-match table rows 1-6; row 3 = no cell at all; not-offered never appears in aidlc cells' }
      versionMark: { enum: [same, diff, unknown, 'null'], note: 'null unless state is enabled or composed-disabled; unknown when the catalog holds no entry of that name OR two or more entries of that name - same folder included (Q1 A; authoredVersion and catalogPluginDir then null)' }
      pluginType: { enum: [stages, overlays, both, other, unknown], note: FR5.4 order - manifest contribution keys, else graph node presence, else unknown }
    evidence: message key of the deciding record (e.g. harness-plugins-listed, compose-stamp-only)
    extras: { composedVersion: 'stamp version', authoredVersion: 'catalog version or null', addedStages: 'graph nodes of this plugin, else manifest stage names' }
    excluded: source-changed is NOT judged (Q2 A); installed-* values never produced for aidlc cells
  - name: CatalogId
    kind: derivation
    rule: '"aidlc-" + first 12 hex of SHA-256(name) (C33; same derivation U15 uses for source ids)'
  - name: AidlcAdoptionSummary
    kind: module-gate value (C34, Governance.aidlcAdoption(snapshotId))
    fields: [snapshotId, plugins, projects(projectKey, orgKey, unknown, enabled[])]
    cache: 'same snapshot cache slot as the C33 page assembly (numbers never disagree)'
  - name: PluginState (existing closed enum - append only)
    kind: enum extension
    appended: composed-disabled (index 5)
    impact: 'PLUGIN_STATE_INDEX gains the entry; STATE_CODES adds c; UnknownReason appends record-unreadable (REASON_CODES ru); existing required-fields and today''s queryless answers stay byte-identical (C33)'
```

## 요약

- 판정 결과는 셀 값 객체 하나(두 축 + 유형 + 근거)이고, 응답은 C33의 선택 필드로만 나간다.
- Q1 A: 같은 이름이 두 폴더 이상이면 `authoredVersion`은 null·`versionMark`는 unknown("저작 버전 모름").
- Q2 A: `source-changed`는 판정하지 않는다(버전 비교가 어긋남을 보임).

## Assumptions & Open Questions

- [assumption] `addedStages`의 원본 우선순위: 그 프로젝트 그래프에 그 플러그인 노드가 있으면 그래프(slug·phase), 없으면 매니페스트 단계 이름(phase null) — C33 설명 그대로.
