# 성능 설계 — U8 보고와 분석

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.63~NFR1.67), `scalability-requirements.md`(NFR1.68~NFR1.70), `functional-design/rules.md`(BR61~BR68), `logical-components.md`.

| 요구 | 설계 |
|---|---|
| NFR1.63 요약 1초 | 입구가 U4 `view()`의 IndexSlot에서 인텐트 키를 `intentsOf(slot.snapshot)`(U4 입구가 이미 내보냄)으로 얻고, 인텐트마다 `slot.timeline(intentKey)`(인텐트마다 처음 부를 때 만들어지고 그 스냅샷 동안 재사용)의 runs·events를 한 번씩만 훑는다. 타입은 U4 index.ts가 `Timeline` 타입을 내보내도록 한 줄 더한다(U4 변경 목록, 더하기만 — 다른 단위는 입구만 가져오는 ESLint 규칙과 맞춤). 첫 요청 예산: 설계 한계 규모에서 타임라인 2,000개 만들기 + U5 번들 만들기 + 계산이 한 번에 들므로 첫 요청(캐시 없음) 2초, 같은 스냅샷의 두 번째부터 1초로 나눠 시험한다(U4 `/decisions/totals` 첫 요청 1초 + U5 `/cost/summary` 첫 요청 1초가 상한, 둘이 같은 스냅샷 데이터를 각자 묶음). 그 밖: 실행마다 `periodRunTotal` 한 번, 사람 의사결정 점 수 세기, 첫 활동·끝난 시각을 같은 반복에서 구함. U5는 `summary({level:'org', from, to})` 한 번(조직 줄과 합계 함께). 조직별 묶음은 U3 조직 목록에서 projectKey → orgKey 맵을 한 번 만들어 씀. 요약은 캐시하지 않음(기간이 다양, NFR1.69) |
| NFR1.64 분석 | 결과 캐시: 열쇠 `snapshotId + kind + from + to`, 최근 8개(Map 삽입 순서로 오래된 것부터 버림), 스냅샷이 바뀌면 비움. 병목: 실행마다 `waitEntries` 한 번 + R 점 세기. 품질: 칸 배열을 먼저 만들고(최대 주 14칸 또는 달 수) 점마다 칸 번호를 이진 검색. 조직 비교: U6 `view().judgement`의 칸 줄을 프로젝트 → 조직 맵으로 한 번 훑음. 규칙 확산: 비교 글자 → 묶음 Map 한 번 |
| NFR1.65 화면 1초 | 탭마다 자기 API만 부름. 기간을 바꾸면 이전 요청을 `AbortController`로 취소. 막대는 Cloudscape 기본 요소 + CSS 너비(차트 라이브러리 없음) |
| NFR1.66 내보내기 | PDF·PNG: 누르면 먼저 `import('./export/render.ts')`(한 번 불린 뒤는 모듈 캐시), 보고 영역 DOM 하나만 `toCanvas`(html-to-image, `pixelRatio: 2`, `skipFonts: true`, 배경 흰색) → 높이 16,000px를 넘으면 PNG는 안내, PDF는 영역을 쪽 높이로 잘라 여러 번 그림(NFR1.70). Markdown·CSV는 지금 화면의 PeriodSummary로 바로(서버를 다시 부르지 않음) |
| NFR1.67 묶음 | `vite.config.ts` Rolldown `codeSplitting.groups`에 `{ name: 'report-export', test: html-to-image·jspdf의 node_modules 경로 정규식, includeDependenciesRecursively: false }` 그룹을 지금 `markdown` 그룹 옆에 더함. `render.ts`만 두 라이브러리를 가져오고(ESLint), 보고 화면은 `import()`만. `scripts/check-bundle.mjs`는 빌드 manifest(이미 켜져 있음, 키는 Vite root `src/web` 기준)를 읽는 순수 함수 `checkChunks(manifest, readFile)`로 판정한다: ① 이름이 `report-export`인 조각이 정확히 하나, ② 출발점 = `isEntry` 항목들(보고 화면은 register.ts가 정적으로 가져오므로 index 조각 안에 있음 — 따로 항목이 없음). 출발점에서 정적 `imports`로 닿는 조각들 중 두 라이브러리 코드를 가진 것이 없음, 그리고 `render.ts`(키 `u8-reports-analytics/export/render.ts`)는 출발점의 `dynamicImports`로만 닿음 — manifest에는 모듈 목록이 없으므로 조각 파일 안의 표지 글자로 판정: 압축에 살아남는 문자열 리터럴을 라이브러리마다 하나씩(코드 생성 때 실제 빌드에서 확인해 상수로 적음 — 예: jsPDF의 오류 문구 글자, html-to-image의 foreignObject SVG 이름공간 글자 근처의 고유 문자열), 양성 시험(그 글자가 `report-export` 조각에 있음)과 음성 시험(index 조각에 없음)을 함께 둠, ③ `report-export` 조각 gzip 150KB 이하. 실행 부분은 결과를 한 줄씩 출력하고 실패면 종료 코드 1. 음성 시험: 가짜 manifest(정적 import로 닿음, 조각 둘, 크기 초과) → 실패 |
| NFR1.68~NFR1.70 | 위와 같음: 선형 반복, 캐시 8개, 그림 높이 나눔(scalability-design.md) |

## Assumptions & Open Questions

None.
