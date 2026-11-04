# 성능 요구 — U8 보고와 분석

> 입력: `inception/requirements-analysis/requirements.md`(NFR1: 대시보드 3초, 화면 이동 1초, 시연 규모 조직 5·프로젝트 10·인텐트 100·감사 이벤트 2만 건), `construction/u8-reports-analytics/functional-design/rules.md`(BR61~BR69), `functional-spec.md`(W34~W36), U1~U7 `performance-requirements.md`(NFR1.1~NFR1.62, 그대로 유효).
>
> 측정 조건: U4~U6과 같다. **시연 규모** = 샘플 데이터 + 이 저장소 자신의 기록. **설계 한계 규모** = 시험 안에서 만든 합성 스냅샷: 조직 20개, 프로젝트 200개, 인텐트 2,000개, 단계 실행 40,000개(인텐트마다 20), 의사결정 점 100,000개, 학습 규칙 줄 5,000개, 플러그인 칸 줄 200,000개(U6 NFR1.52와 같음). 캐시 있음/없음은 같은 snapshotId의 두 번째 요청 / 첫 요청. GitHub Actions에서는 시간 판정에 2배 여유.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.63 | `GET /reports/summary` (기간 하나) | 시연 규모 200ms, 설계 한계 규모: 같은 스냅샷의 두 번째 요청부터 1초, 첫 요청(타임라인·U5 묶음 만들기 포함) 2초 이내(NFR Design 리뷰에서 나눔, 단계 실행마다 C12 기간 함수 한 번 + U5 `summary()` 한 번 + 조직별 합). 응답 크기는 조직 수에 비례(조직 20개 10KB 이하) | 통합 시험(시간 측정, 합성 스냅샷 — U4·U5·U6 입구는 대역이라 실제 U4 해석·U5 묶음 첫 빌드 시간은 들어 있지 않음. 실제 U4·U5로 인텐트 2,000개 첫 요청을 한 번 재는 일은 Build and Test 몫) |
| NFR1.64 | `GET /analytics/{bottleneck,quality,org-comparison,rule-spread}` | 설계 한계 규모: 캐시 있음 100ms, 없음 1초 이내. 결과는 (snapshotId, kind, from, to) 열쇠로 최근 8개만 캐시 | 통합 시험 |
| NFR1.65 | 보고 화면이 열려 요약 탭이 다 보임, 탭·기간 바꿈 (FR4.7 이동 1초) | 시연 규모 1초 이내 | 끝-끝 시험 |
| NFR1.66 | 내보내기 시간 (W35) | 시연 규모(조직 2개 + 미분류, 샘플 기준 기간, Playwright Chromium): PDF·PNG 5초 이내(라이브러리 처음 불러오기 포함), Markdown·CSV 300ms 이내. 그리는 동안 화면은 멈추지 않고 버튼만 '만드는 중' | 끝-끝 시험(누름 → 내려받기 이벤트까지 시간, CI 2배) |
| NFR1.67 | 내보내기 라이브러리는 첫 화면과 보고 화면 묶음에 넣지 않는다. 라이브러리를 가져오는 파일은 `src/web/u8-reports-analytics/export/render.ts` 하나이고, 보고 화면은 그 파일을 `import()`로만 부른다. `vite.config.ts`의 Rolldown `codeSplitting.groups`(지금 `markdown` 조각과 같은 방식)에 `name: 'report-export'` 그룹(html-to-image·jspdf, `includeDependenciesRecursively: false`)을 더해 이름 고정 조각에 모은다 | `scripts/check-bundle.mjs`를 넓힌다(마크다운 검사는 그대로): ① 빌드 manifest에서 `report-export` 조각이 정확히 하나, ② 진입(index.html)과 보고 화면 조각(manifest 키가 `src/web/u8-reports-analytics/ReportsPage.tsx`인 조각)에서 정적 import로 닿는 조각들의 모듈 목록에 `node_modules/jspdf`·`node_modules/html-to-image`가 없음, ③ `report-export` 조각 하나의 gzip 150KB 이하(jsPDF가 스스로 `import()`하는 html2canvas·dompurify·canvg 조각은 우리가 부르지 않으므로 한계에 넣지 않고, 정적으로 닿지 않는지만 ②로 확인), ④ 넘으면 빌드 실패 — 대응은 jsPDF 대신 더 작은 PDF 만들기로 바꿀지 NFR Design에서 다시 정함. 검사 함수는 manifest를 받는 순수 함수로 두고 음성 시험(정적 import를 넣은 가짜 manifest → 실패, 조각 둘 → 실패)을 단위 시험으로 둔다 |

## Assumptions & Open Questions

None.
