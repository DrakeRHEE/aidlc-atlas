# 기능 명세 — U8 보고와 분석

> 입력: `entities.md`, `rules.md`(BR61~BR69), `inception/units-generation/unit-of-work.md`(U8, R-01), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(US5.2, US5.3, US5.5~US5.9), `inception/requirements-analysis/requirements.md`(FR14, FR16, NFR8), `inception/domain-design/components.md`(ReportExporter, WebUI), `inception/contract-design/contract-summary.md`(C8, C9, C12, C13, C14), U3~U7 기능 설계, 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A, Q3 A, Q4 A).
>
> 흐름과 상태 전이는 이 문서가 기준이다. 엔터티 관계(7절)와 규칙 요약(8절)은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

- 기간 요약 화면: 지난주·지난달 등 기간의 완료·진행 인텐트, 경과·대기 시간, 비용, 의사결정 수, 조직별 비교(US5.2, FR14.1).
- 요약 내보내기: PDF·PNG(화면 그림), Markdown·CSV(값), CSV 수식 막기(US5.3, FR14.2, FR14.3).
- 분석(Could): 병목(US5.5), 품질 신호(US5.6), 조직 간 비교(US5.7), 학습된 규칙 확산(US5.8).
- 사내 도구 링크(US5.9, FR16.5)는 다음 인텐트로 넘겼다(Q1 A, BR69.1).

이 단위가 만드는 스토리: US5.2, US5.3, US5.5, US5.6, US5.7, US5.8(`inception/user-stories/stories.md`). US5.9는 넘김.

경계: 이미 계산된 값(U3 조직, U4 단계 실행·의사결정·시간 계산 C12, U5 비용, U6 플러그인 판정, U2 규칙 줄)을 기간으로 묶어 보일 뿐, 기록을 새로 해석하지 않는다.

## 2. 흐름

### W34 기간 요약 보기 (US5.2)

1. 메뉴 '보고'를 누르면 /reports(요약 탭)를 연다. 주소에 기간이 없으면 `GET /reports/summary`를 from·to 없이 부른다: 서버가 처음 기간(BR61.1 — 실제 모드 지난주, 샘플 모드 샘플 기준 기간)을 서버 시간대로 정해 계산하고 meta.defaultPeriod·meta.timeZone으로 돌려준다. 화면은 그 값으로 기간 고르기와 주소를 채운다. 그 뒤 preset(이번 주 등)은 meta.timeZone의 오늘로 화면이 날짜를 만든다(BR61.1).
2. 기간을 고르면 `GET /reports/summary?from&to`. 서버는 기간을 검사하고(BR61.3) 같은 스냅샷으로 U4·U5 입구 값을 받아(BR68.1) BR62.1~BR62.6을 계산한다.
3. 화면: 숫자 카드 다섯(완료·진행 인텐트, 경과 시간(대기 n시간), 비용(추정), 의사결정), 조직별 표, 각주(비용은 U5 각주, 끝난 시각 모르는 완료 인텐트 줄). 응답 meta.timeZone이 날짜를 만들 때 쓴 시간대와 다르면 meta 값으로 날짜를 다시 만들어 한 번 다시 부른다(같은 기간 preset 유지). 각주에 진행 중 단계 시간 안내(BR62.3).
4. 활동이 없으면 '이 기간에는 활동이 없습니다'와, 그때 진행 중이던 인텐트가 있으면 그 수 한 줄(BR62.7).
5. 기간을 바꾸면 주소 query를 바꾸고 다시 부른다.

### W35 요약 내보내기 (US5.3)

1. [PDF]·[PNG]·[Markdown]·[CSV] 중 하나를 누른다(요약이 그려져 있고 활동이 있을 때만 누를 수 있음).
2. PDF·PNG: 그리기 라이브러리를 처음 한 번 불러오고(지연 로딩), 보고 영역을 라이트 모양으로 그려 파일을 만든다(BR63.1). 만드는 동안 버튼은 '만드는 중' + 비활성.
3. Markdown·CSV: 지금 화면의 PeriodSummary 값으로 글을 만든다(BR63.2~BR63.4). 서버를 다시 부르지 않는다(화면과 같은 값).
4. 브라우저 내려받기로 `atlas-summary-<from>_<to>.<ext>`(BR63.5). 성공하면 낭독 알림 '내려받았습니다: <파일 이름>'.
5. 실패하면 파일 없이 오류 알림(BR63.1 violation).

### W36 분석 보기 (US5.5~US5.8)

1. 탭 병목·품질: 요약과 같은 기간으로 `GET /analytics/bottleneck|quality?from&to`. 주소에 기간이 없으면(예: `/reports?tab=bottleneck`으로 바로 옴) 탭과 상관없이 먼저 `GET /reports/summary`를 기간 없이 불러 meta.defaultPeriod로 주소를 채운 뒤 탭 API를 부른다(기간 고르기와 표가 같은 기간). 탭 조직 비교·규칙 확산: 기간 없이 `GET /analytics/org-comparison|rule-spread`.
2. 병목: 단계별 표와 조직별 표, 정렬 [평균 대기 순 | 변경 요청 순](BR64.2).
3. 품질: 칸(주·달)마다 리뷰 수·NOT-READY 수·지적(Major·Minor·그 밖) 막대와 같은 값의 표, 아래 '커버리지 정보 없음'(BR65.2).
4. 조직 비교: 한 표(인텐트 수, 완료율, 평균 경과 시간, 플러그인 적용률 + 확인 불가 줄 수).
5. 규칙 확산: 묶음 목록(글, 'N개 스페이스', 스페이스 이름들, 처음 배운 날)과 스페이스별 학습 규칙 수 표. 묶음을 펴면 각 스페이스의 팀 화면 링크(U3).

## 3. 상태 전이

### 보고 화면 (요약 탭)

```mermaid
stateDiagram-v2
    [*] --> loading
    loading --> ready: 응답 (활동 있음)
    loading --> empty: 응답 (활동 없음)
    loading --> error: 400 / 409 / 네트워크
    ready --> loading: 기간 바꿈 / 데이터 다시 읽음
    empty --> loading: 기간 바꿈 / 데이터 다시 읽음
    error --> loading: 다시 시도 / 기간 바꿈
    ready --> exporting: 내보내기 누름
    exporting --> ready: 파일 내려받음 / 실패 알림
```

텍스트 보기: 화면은 불러오는 중에서 시작해, 활동이 있으면 준비, 없으면 빈 상태, 오류면 오류 상태가 된다. 기간을 바꾸거나 데이터가 다시 읽히면 다시 불러온다. 준비 상태에서 내보내기를 누르면 만드는 중이 되었다가, 내려받거나 실패를 알린 뒤 준비로 돌아간다. 빈 상태와 오류 상태에서는 내보내기를 누를 수 없다.

## 4. API (C8을 확정)

| 경로 | 매개변수 | 응답 data |
|---|---|---|
| `GET /reports/summary` | `from`, `to`(둘 다 있거나 둘 다 없음 — 없으면 처음 기간), `timeZone`(선택, 서버와 같아야 함) | PeriodSummary `{ period: { from, to, timeZone }, dataMode, generatedAt, hasActivity, totals, byOrg[], completedWithoutTime }` (startMs·endMs는 응답에 없음) |
| `GET /analytics/bottleneck` | `from`, `to`(선택, 둘 다) | `{ byStage: BottleneckRow[], byOrg: BottleneckRow[] }` (줄에 otherClosedWaits) |
| `GET /analytics/quality` | `from`, `to`(선택) | `{ granularity, buckets: QualityBucket[](bucketStart, bucketEnd, reviews, notReady, findingsCritical·Major·Minor·Other), coverage: 'none' }` |
| `GET /analytics/org-comparison` | 없음(from·to가 오면 400) | `{ rows: OrgComparisonRow[] }` |
| `GET /analytics/rule-spread` | 없음(from·to가 오면 400) | `{ groups: RuleGroup[], bySpace: { spaceKey, label, learnedCount }[] }` |

- meta: `snapshotId`, `timeZone`(서버, U5 CostLedger.timeZone 하나에서), `dataVersion`, `/reports/summary`만 `defaultPeriod`(BR61.1: `{ preset, from, to, basis: today | sample }`). 시간 값은 반올림 전 숫자(화면이 소수 첫째 자리로), 비용은 `'12.34'` 글자 또는 null.
- C8과 다른 점(더하는 변경 + 하나 느슨하게): `timeZone`을 선택으로(BR61.3), C8 스키마의 `periodStart`·`periodEnd`·`timeZone` 세 칸을 `period: { from, to, timeZone }` 하나로 묶고, `metrics`를 `totals`로 부르며, `hasActivity`·`completedWithoutTime`·`costExcludedIntents`를 더하고, `byOrg` 줄 모양을 OrgSummaryRow로, 분석 응답 모양을 확정. `/analytics/{kind}`의 `tool-links`는 이번 버전에 없음(404, BR69.1). 계약 문서 C8에 이 단계가 반영한다.
- 오류: 400 INVALID_INPUT(field만), 404(모르는 kind), 409 READ_IN_PROGRESS(BR68.1). GET만.

## 5. 화면

| 화면 | 자리 | 내용 |
|---|---|---|
| 보고 (`/reports`, 메뉴 '보고') | U1 앱 틀 라우트·메뉴 등록(C13) | 탭 다섯(BR68.2), 기간 고르기(이번 주·지난주·이번 달·지난달·직접), 데이터 모드 표기(샘플·실제) |
| 요약 탭 | 보고 화면 | 머리 줄 + 숫자 카드 다섯 + 조직별 표 + 내보내기 버튼 넷 + 각주 |
| 병목 탭 | 보고 화면 | 단계별 표, 조직별 표, 정렬 버튼 |
| 품질 탭 | 보고 화면 | 칸별 막대(색 + 글자 값), 같은 값의 표, '커버리지 정보 없음' |
| 조직 비교 탭 | 보고 화면 | 한 표 |
| 규칙 확산 탭 | 보고 화면 | 묶음 목록, 스페이스별 수 표 |

- 막대·차트는 표와 같은 값을 글자로도 보인다(색만으로 뜻을 전하지 않음, NFR7). 차트 모양은 U5 비중 막대와 같은 방식을 쓴다.
- 문구 키는 `u8.`로 시작하고 ko·en 모두 둔다. 샘플 모드 문구는 BR58.1을 따른다.
- 역할 첫 화면(U7 BR57.1)은 바꾸지 않는다(보고는 메뉴로 연다).

## 6. 샘플 데이터로 확인하는 기준

| 확인 | 기대 |
|---|---|
| 샘플 기준 기간(2026-10-01 ~ 10-31, 샘플 모드 처음 화면, ATLAS_DEMO_SELF=off) | 완료 1 이상(BR68.3의 dashboard-filters), 진행 인텐트, 경과 시간, 비용 $, 의사결정 수, 조직 demo-data·demo-platform·미분류 줄. 조직 줄 합 = 전체(반올림 전 값으로 비교) (AC5.2.1). 정확한 숫자는 시험이 샘플 기록에서 계산해 고정 |
| 기간 = 모든 기록, 진행 중 실행 없는 시험 입력 | 인텐트 경과·대기 합 = U4 `/decisions/totals` (BR62.3, R-01) |
| 2026-08-01 ~ 09-30 | 완료 3(usage-metrics-pipeline, order-history-export, invoice-pdf-export) — 끝난 시각 판정 확인 (BR62.1) |
| 활동 없는 기간(예: 2026-01-01 ~ 2026-01-07) | '이 기간에는 활동이 없습니다', 내보내기 비활성 (AC5.2.2) |
| [PDF]·[PNG]·[Markdown] | 파일 이름 `atlas-summary-2026-10-01_2026-10-31.*`. PDF·PNG는 그릴 영역(DOM)에 화면과 같은 머리 줄·숫자 글자가 있고 파일 형식 표지(`%PDF-`, PNG 시그니처)가 맞음, Markdown은 같은 숫자 글자 (AC5.3.1) |
| [CSV] | BOM + 열 이름 9개(row_type 포함) + 조직 줄 + total 줄, 엑셀 형식 규칙 (AC5.3.2) |
| CSV 수식 | 조직 이름 '=SUM(A1)', '+1', '-2', '@x'(시험 고정 입력) → `'=SUM(A1)` 등 (AC5.3.3) |
| 병목(샘플, 기간 없음) | 단계별 평균 승인 대기 순위와 변경 요청 수(orders order-history-export, insights dashboard-filters의 GATE_REJECTED) (AC5.5.1) |
| 품질(샘플, 샘플 기준 기간 → 주 칸) | 주 칸마다 리뷰 수, NOT-READY 1 이상, Major 1·Minor 2(BR68.3의 dashboard-filters), 승인과 D 점을 두 번 세지 않음, '커버리지 정보 없음' (AC5.6.1) |
| 조직 비교(샘플, 조직 2개 + 미분류; 이 저장소 포함 시 조직 3개) | 한 표에 인텐트 수, 완료율, 평균 경과 시간, 플러그인 적용률 (AC5.7.1). 조직 3개는 서버 시험이 U7의 임시 앱 루트(가짜 origin)로 확인 |
| 규칙 확산(샘플) | orders/default와 insights/default의 같은 학습 규칙이 '2개 스페이스'로 묶임 (AC5.8.1) |
| 사내 도구 링크 | `/analytics/tool-links` 404, 인텐트 상세에 영역 없음 (US5.9 넘김) |

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
    REPORT_PERIOD ||--|| PERIOD_SUMMARY : "기간"
    PERIOD_SUMMARY ||--|| SUMMARY_METRICS : "전체"
    PERIOD_SUMMARY ||--o{ ORG_SUMMARY_ROW : "조직별"
    ORG_SUMMARY_ROW ||--|| SUMMARY_METRICS : "숫자"
    PERIOD_SUMMARY ||--o{ EXPORT_FILE : "내보내기"
    REPORT_PERIOD ||--o{ BOTTLENECK_ROW : "기간 (선택)"
    REPORT_PERIOD ||--o{ QUALITY_BUCKET : "기간 (선택)"
    ORG_COMPARISON_ROW }o--|| ORG : "조직"
    RULE_GROUP }o--o{ SPACE : "스페이스"
```

텍스트 보기: 기간 하나에 기간 요약 하나가 있고, 요약은 전체 숫자 한 묶음과 조직별 줄 여럿을 가진다. 요약에서 파일을 여러 개 내보낼 수 있다. 병목 줄과 품질 칸은 기간을 받을 수 있다(없으면 전체). 조직 비교 줄은 조직 하나에, 규칙 묶음은 스페이스 여럿에 이어진다.

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

| 묶음 | ID | 무엇 |
|---|---|---|
| 기간 | BR61.1~BR61.3 | 월요일 시작 주·달력 달, 기간 경계, 입력 검사 |
| 기간 요약 | BR62.1~BR62.7 | 완료·진행, 잘라 더한 시간, 비용, 의사결정, 조직별, 빈 상태 |
| 내보내기 | BR63.1~BR63.5 | PDF·PNG 그림, Markdown·CSV 값, 수식 막기, 파일 이름 |
| 병목 | BR64.1~BR64.2 | 평균 승인 대기·변경 요청, 순위 |
| 품질 | BR65.1~BR65.2 | 판정·심각도 추이, 커버리지 정보 없음 |
| 조직 비교 | BR66.1~BR66.2 | 도입 지표, 플러그인 적용률 |
| 규칙 확산 | BR67.1~BR67.2 | 학습 규칙, 같은 내용 묶기 |
| 공통·샘플 | BR68.1~BR68.4 | 같은 스냅샷, 화면 탭, 샘플 데이터 더함, C12 기간 함수 |
| 뺀 것 | BR69.1 | US5.9 |

## 9. 오류와 가장자리 경우

| 경우 | 동작 |
|---|---|
| from > to, 없는 날짜, 한쪽만 있음 | 400 INVALID_INPUT → 기간 고르기 아래 오류 문구 |
| timeZone이 서버와 다름 | 400(field timeZone, meta 없음). 화면은 서버가 준 meta.timeZone만 쓰므로 정상 흐름에서는 생기지 않음 — 생기면 기간 없이 다시 불러 처음 기간으로 돌아감 |
| 그 시간대에 00:00이 없는 날 | 그날의 첫 유효 시각(BR61.2) |
| org-comparison·rule-spread에 from·to | 400 INVALID_INPUT(field from) |
| 진행 중인 단계가 기간에 걸침 | 단계 실행 구간을 지금 시각까지 자름(BR62.3, C12 periodRunTotal). 열린 대기도 지금까지 |
| 완료 인텐트인데 단계 끝난 시각이 없음 | 완료 수에서 빼고 각주 한 줄(BR62.1) |
| 비용 정보가 하나도 없음(Kiro만 등) | 비용 카드 '비용 정보 없음', CSV 빈 칸 |
| 플러그인 카탈로그가 비어 있음 | 적용률 '—'(카탈로그 없음) |
| 학습 규칙이 없음 | '학습된 규칙이 아직 없습니다' |
| 그리기 라이브러리 불러오기 실패(오프라인 아님 — 같은 앱에서 나옴, 그래도 실패) | 오류 알림, 파일 없음 |
| 아주 긴 조직 표(PDF) | 여러 쪽으로 나눔 |
| 스냅샷 바뀌는 중 | 409 → U1 오류 문구 + 다시 시도 |
| 서머타임 전환일 | 그날의 실제 00:00 경계(BR61.2), 시험으로 확인 |

## 10. 다른 단위와의 연결

- U1: 앱 틀 라우트·메뉴 등록(`/reports`, '보고'), 오류 문구, 알림.
- U3: 프로젝트 → 조직(미분류 포함), 팀(스페이스) 열쇠와 이름, 팀 화면 링크.
- U4: 단계 실행·의사결정 점·지적 처리(입구 함수), C12 시간 계산 — U8이 C12에 `periodRunTotal`·`periodIntentTotal`을 더하고 `runWaits`를 내보낸다(더하기만, U4 소유 모듈, R-01, BR68.4).
- U5: `summary({ level: 'org', from, to })`(입구 함수, 한 번에 전체 + 조직 줄, snapshotId), 서버 시간대(CostLedger.timeZone), 기간 날짜 규칙과 퍼센트 반올림.
- U6: 플러그인 판정(입구 함수 `view().judgement`).
- U2: 규칙 줄(RuleLine), 감사 기록 생성기(BR68.3: 맨 끝에 U8 샘플 인텐트, 그 항목만 쓰는 선택 필드), 샘플 memory 파일.
- U7: 이 저장소 기록 안내 문구(selfIncluded, 내보내기 머리 줄), '샘플' 표기, `demo/demo-guide.json`에 `reportPeriod` 더함(더하기만).

## Assumptions & Open Questions

- [assumption] 그리기·PDF 라이브러리의 구체 이름과 묶음 크기 기준은 NFR Requirements·NFR Design에서 정한다. 이 문서는 "브라우저 안, 내보내기를 누를 때만 불러옴"까지 정한다(Q2 A).
