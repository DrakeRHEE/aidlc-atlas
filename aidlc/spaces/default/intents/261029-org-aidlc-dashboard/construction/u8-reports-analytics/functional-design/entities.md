# 엔터티 — U8 보고와 분석

> 입력: `inception/units-generation/unit-of-work.md`(U8, R-01), `inception/domain-design/components.md`(ReportExporter, WebUI), `inception/contract-design/contract-summary.md`(C8 `/reports/summary`·`/analytics/{kind}`, C9 스냅샷, C12 시간 계산, C14 읽기), `inception/user-stories/stories.md`(US5.2, US5.3, US5.5~US5.8), `inception/requirements-analysis/requirements.md`(FR14, FR16), U4·U5·U6 기능 설계, 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A, Q3 A, Q4 A).
>
> 아래 YAML이 기준이다. 저장하는 엔터티는 없다. 모두 요청 때 스냅샷(C9)과 U4·U5·U6 입구 함수에서 계산하는 값이고, 내보낸 파일은 사용자의 내려받기 폴더에만 생긴다. US5.9(사내 도구 링크)는 다음 인텐트로 넘겼다(Q1 A).

```yaml
entities:
  - name: ReportPeriod
    owner: ReportExporter
    description: 보고 기간 하나. 이 앱 서버 컴퓨터의 시간대로 하루의 시작과 끝을 정한다
    attributes:
      - { name: preset, type: enum, required: true, allowed: [this-week, last-week, this-month, last-month, custom], description: "Q3 A. 주는 월요일 시작. 화면 주소에만 있고 API는 from·to만 받는다" }
      - { name: from, type: date, required: true, description: "YYYY-MM-DD, 그날 00:00(시간대 기준)부터" }
      - { name: to, type: date, required: true, description: "YYYY-MM-DD, 그날 끝(다음 날 00:00 전)까지. from 이상" }
      - { name: timeZone, type: string, required: true, description: "IANA 이름. 서버 시간대와 같아야 한다(BR61.3)" }
      - { name: startMs, type: integer, required: true, description: "from 00:00의 UTC 밀리초 (포함). 서버 안에서만 쓰고 응답에는 없음" }
      - { name: endMs, type: integer, required: true, description: "to 다음 날 00:00의 UTC 밀리초 (제외). 응답에는 없음" }

  - name: PeriodSummary
    owner: ReportExporter
    description: 기간 요약 (C8, US5.2). 화면과 내보낸 파일이 같은 값을 쓴다
    attributes:
      - { name: period, type: ReportPeriod, required: true }
      - { name: dataMode, type: enum, required: true, allowed: [demo, real] }
      - { name: generatedAt, type: datetime, required: true }
      - { name: hasActivity, type: boolean, required: true, description: "기간 안에 감사 기록 항목이 하나라도 있음 (AC5.2.2)" }
      - { name: totals, type: SummaryMetrics, required: true }
      - { name: byOrg, type: "OrgSummaryRow[]", required: true, description: "조직 이름 순, 미분류는 맨 끝" }
      - { name: completedWithoutTime, type: integer, required: true, min: 0, description: "완료인데 끝난 시각을 몰라 완료 수에서 뺀 인텐트 수 (BR62.1)" }

  - name: SummaryMetrics
    owner: ReportExporter
    description: 요약 숫자 한 묶음 (전체 또는 조직 하나)
    attributes:
      - { name: completedIntents, type: integer, required: true, min: 0 }
      - { name: inFlightIntents, type: integer, required: true, min: 0 }
      - { name: elapsedHours, type: number, required: true, min: 0, description: "U4와 같은 단계 실행 정의(approved + 진행 중 실행)의 경과를 기간으로 자른 합 (Q4 A, BR62.3, C12)" }
      - { name: waitHours, type: number, required: true, min: 0, description: "같은 실행들의 승인 대기를 기간으로 자른 합" }
      - { name: costUsd, type: string, required: false, description: "'12.34'. null = 기간 안 비용 정보 없음 (U5 BR37)" }
      - { name: costExcludedIntents, type: integer, required: true, min: 0, description: "U5 제외 건수(정보 없음)" }
      - { name: decisionCount, type: integer, required: true, min: 0, description: "사람 의사결정 수 (U4 BR33.2)" }

  - name: OrgSummaryRow
    owner: ReportExporter
    description: 기간 요약의 조직 한 줄
    attributes:
      - { name: orgKey, type: string, required: true, description: "U3 orgKey. 미분류 = 'unassigned' (UNASSIGNED_ORG_KEY)" }
      - { name: orgName, type: string, required: true, description: "U3 OrgSummary.displayName (미분류 = U3 값 '미분류'). 화면은 orgKey unassigned를 언어에 맞게 그림" }
      - { name: metrics, type: SummaryMetrics, required: true }

  - name: ExportFile
    owner: ReportExporter
    description: 내려받는 파일 하나 (화면에서 만듦, Q2 A)
    attributes:
      - { name: format, type: enum, required: true, allowed: [pdf, png, markdown, csv] }
      - { name: fileName, type: string, required: true, description: "atlas-summary-<from>_<to>.<pdf|png|md|csv>" }
      - { name: source, type: enum, required: true, allowed: [rendered-area, summary-data], description: "pdf·png = 화면의 보고 영역을 그린 그림, markdown·csv = PeriodSummary 값" }

  - name: BottleneckRow
    owner: ReportExporter
    description: 병목 분석 한 줄 (US5.5). 단계별 표와 조직별 표가 같은 모양
    attributes:
      - { name: group, type: enum, required: true, allowed: [stage, org] }
      - { name: key, type: string, required: true, description: "단계 slug 또는 U3 orgKey(미분류 = 'unassigned')" }
      - { name: label, type: string, required: true }
      - { name: closedWaits, type: integer, required: true, min: 0, description: "기간 안에 결정으로 끝난 승인 대기 수" }
      - { name: avgWaitHours, type: number, required: false, description: "null = closedWaits 0" }
      - { name: openWaits, type: integer, required: true, min: 0, description: "기간 끝(또는 지금)에 아직 끝나지 않은 대기 수 — 끝이 없거나 기간 뒤에 끝남 (평균에 넣지 않음)" }
      - { name: otherClosedWaits, type: integer, required: true, min: 0, description: "결정 없이 끝난 대기 수 (평균에 넣지 않음)" }
      - { name: changeRequests, type: integer, required: true, min: 0, description: "기간 안 GATE_REJECTED 수" }

  - name: QualityBucket
    owner: ReportExporter
    description: 품질 신호의 기간 칸 하나 (US5.6)
    attributes:
      - { name: bucketStart, type: date, required: true, description: "칸에서 실제로 센 첫날 (주 월요일·달 1일, 기간에 일부만 걸리면 from)" }
      - { name: bucketEnd, type: date, required: true, description: "칸에서 실제로 센 마지막 날 (기간에 일부만 걸리면 to)" }
      - { name: granularity, type: enum, required: true, allowed: [week, month] }
      - { name: reviews, type: integer, required: true, min: 0, description: "REVIEW_COMPLETED 수" }
      - { name: notReady, type: integer, required: true, min: 0, description: "그중 Verdict NOT-READY" }
      - { name: findingsCritical, type: integer, required: true, min: 0 }
      - { name: findingsMajor, type: integer, required: true, min: 0 }
      - { name: findingsMinor, type: integer, required: true, min: 0 }
      - { name: findingsOther, type: integer, required: true, min: 0, description: "심각도가 없거나 Critical·Major·Minor가 아닌 값" }
      - { name: coverage, type: enum, required: true, allowed: [none], description: "이번 버전은 늘 none = '커버리지 정보 없음'" }

  - name: OrgComparisonRow
    owner: ReportExporter
    description: 조직 간 비교 한 줄 (US5.7). 기간 없이 지금까지 전체
    attributes:
      - { name: orgKey, type: string, required: true, description: "U3 orgKey. 미분류 = 'unassigned'" }
      - { name: orgName, type: string, required: true, description: "U3 OrgSummary.displayName (미분류 = '미분류')" }
      - { name: intentCount, type: integer, required: true, min: 0, description: "보관됨 제외" }
      - { name: completedCount, type: integer, required: true, min: 0 }
      - { name: completionRate, type: number, required: false, description: "0~100, 소수 첫째 자리. intentCount 0이면 null" }
      - { name: avgElapsedHours, type: number, required: false, description: "완료 인텐트마다 C12 intentTotal(U4 합계와 같은 값)의 경과 평균. 완료 0이면 null" }
      - { name: pluginAdoptionRate, type: number, required: false, description: "0~100. 분모 0이면 null" }
      - { name: pluginLinesCounted, type: integer, required: true, min: 0, description: "적용률 분모(켜짐 + 설치됐지만 꺼짐 + 적용 안 됨 칸 줄)" }
      - { name: pluginLinesUnknown, type: integer, required: true, min: 0, description: "확인 불가 칸 줄 (분모에서 뺌)" }

  - name: RuleGroup
    owner: ReportExporter
    description: 같은 내용의 학습 규칙 묶음 (US5.8)
    attributes:
      - { name: text, type: string, required: true, description: "처음 나온 줄의 원문 (가장 이른 learnedAt, 같으면 spaceKey 순)" }
      - { name: spaces, type: "string[]", required: true, description: "spaceKey(projectKey/space) 목록, 순서대로" }
      - { name: spaceCount, type: integer, required: true, min: 1 }
      - { name: firstLearnedAt, type: date, required: true }
      - { name: files, type: "string[]", required: true, allowed: [team, project, phase] }
```

## 엔터티 요약

| 엔터티 | 무엇 | 어디에 |
|---|---|---|
| ReportPeriod | 보고 기간(월요일 시작 주, 달력 달, 직접 고르기) | 요청 query |
| PeriodSummary / SummaryMetrics / OrgSummaryRow | 기간 요약과 조직별 줄 | `GET /reports/summary` |
| ExportFile | PDF·PNG·Markdown·CSV 파일 | 브라우저가 만들어 내려받기 |
| BottleneckRow | 단계·조직별 평균 승인 대기와 변경 요청 | `GET /analytics/bottleneck` |
| QualityBucket | 주·달별 리뷰 판정과 지적 심각도 | `GET /analytics/quality` |
| OrgComparisonRow | 조직별 도입 지표 | `GET /analytics/org-comparison` |
| RuleGroup | 여러 스페이스에 있는 같은 학습 규칙 | `GET /analytics/rule-spread` |

## Assumptions & Open Questions

None.
