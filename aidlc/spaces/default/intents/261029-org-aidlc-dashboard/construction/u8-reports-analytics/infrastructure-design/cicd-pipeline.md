# CI/CD 파이프라인 — U8 보고와 분석

> 입력: U1~U7 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간, 기존 시험 고치기 원칙), `construction/u8-reports-analytics/nfr-design/`(performance-design.md NFR1.67, security-design.md NFR2.45·NFR5.10, reliability-design.md NFR6.68·NFR8.8·NFR9.15, logical-components.md 변경 목록), `infrastructure-specification.md`, team.md.
>
> 흐름과 작업 두 개(`verify`, `audit`)는 그대로다(워크플로 파일은 뒤의 CI Pipeline 단계가 만든다). U8의 CI 변경은 모두 `npm run verify` 안(설정·시험·생성기·묶음 검사)에 있고 워크플로 YAML 변경은 없다. 새 의존 둘은 `npm ci`가 `package-lock.json`대로 설치한다.

## U8이 더하는 것

1. **의존**: `package.json` `dependencies`에 `html-to-image ~1.11.13`, `jspdf ~4.2.1`, `package-lock.json` 갱신·커밋. `npm run audit`(높음 이상 0) 관문은 그대로이며 새 의존도 이 검사를 받는다.
2. **Vitest 설정**: `server` include에 `tests/u8-reports-analytics/server/**/*.test.ts`·`tests/u8-reports-analytics/web/**/*.test.ts`(DOM 없는 순수 함수: csv, markdown, escape, filename), `web` include에 `tests/u8-reports-analytics/web/**/*.test.tsx`. 경로 기준 둘을 더함: `src/server/u8-reports-analytics/calc/**` 줄 95, `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` 줄 95. `coverage.exclude`에 `src/web/u8-reports-analytics/export/render.ts`. 기존 기준(전체 80, time-rules 95, u5 ledger 95, u6 rules 95) 그대로. `scripts/check-bundle.mjs`의 `checkChunks` 시험(`tests/u8-reports-analytics/server/check-bundle.test.ts`, 가짜 manifest)도 `server` 프로젝트. 요구별 시험 파일: NFR1.68 `server/scale.test.ts`(합성 스냅샷 N과 2N 시간 비 2.5배 이하), NFR1.69 `server/routes.test.ts`(설계 한계 규모 응답 바이트 1MB 이하, 캐시 8개 넘으면 오래된 것 버림), NFR1.70 `web/pages.test.ts`(쪽 나누기 순수 함수 — 아래), NFR7.19 `web/i18n.test.ts`(`u8.*` ko·en 키 같음) — 모두 server 프로젝트(DOM 없음). 쪽 나누기 계산은 `render.ts` 밖의 순수 함수 `src/web/u8-reports-analytics/export/pages.ts` `pageSlices(heightCssPx, widthCssPx, pixelRatio)`(A4 가로 비율로 자른 [top, height] 목록, 그림 한 장 16,000px 한계, PNG 가능 여부)로 두고 경로 기준 95% 목록에 더한다(`export/{csv,markdown,escape,pages}.ts`). 시험은 조직 200개 높이에 해당하는 값으로 쪽 수·마지막 쪽 높이·PNG 불가를 단언한다. `render.ts`는 그 결과대로 그리기만 하고 끝-끝이 샘플(한 쪽)로 덮는다.
3. **ESLint**: `src/server/u8-reports-analytics/**` 블록(쓰기 fs·`child_process`·네트워크·전역 fetch·런타임 RegExp 금지, U3~U7은 입구만 — U1~U7 제한 다시 적음), 앞 단위 블록과 U8 밖 `src/web/**`에 `u8Whole`, `html-to-image`·`jspdf`는 `src/**`에서 금지하고 `render.ts`만 풂. 린트 시험(`lint-boundaries.test.ts`).
4. **빌드·묶음 검사**: `vite.config.ts` `codeSplitting.groups`에 `report-export` 그룹, `assetsInlineLimit` 주석 고침. `scripts/check-bundle.mjs`를 manifest 순수 함수 `checkChunks`로 나누고 `report-export` 검사(정확히 하나, `isEntry`에서 정적으로 닿지 않음, `render.ts`는 `dynamicImports`로만, gzip 150KB, 라이브러리마다 표지 글자 — 코드 생성 때 실제 빌드에서 고름)를 더함. 기존 `markdown` 검사 그대로. jsPDF의 선택 의존(canvg, dompurify, core-js 등)은 `npm ci`로 설치되며, jsPDF가 그것들을 `import()`로만 부르므로 Rolldown이 `report-export` 밖의 별도 지연 조각으로 나눌 수 있다 — 그 조각들은 우리가 부르지 않고, 진입에서 정적으로 닿지 않는지만 ②로 검사한다(크기 한계 밖). 코드 생성 때 실제 빌드 출력으로 그 조각 목록과 `report-export` gzip 크기를 코드 생성 요약에 적는다. 첫 `npm run audit` 결과(전체 잠금 파일)도 같이 적는다. `npm run check:bundle`은 verify 마지막 그대로.
5. **CSP**: `src/server/http/app.ts`에 `img-src 'self' data:` 한 항목 + 주석. 서버 시험 하나(헤더에 그 항목, `script-src 'self'`, `connect-src` 없음). 끝-끝 위반 감시 `watchCsp`를 `tests/e2e/u4-decisions-time/decisions.spec.ts`에서 `tests/e2e/helpers/csp.ts`로 옮기고 U4 spec이 가져옴(U4 확인 수 그대로).
6. **샘플 데이터**: 생성기는 시드 하나의 난수 흐름을 모든 인텐트·클론이 차례로 나눠 쓰므로 새 항목은 `DEMO_INTENTS` **맨 끝(billing 뒤)** 에 붙인다. 순서: (1) 시작 전 `git status`로 `demo/workspaces`에 커밋 안 된 변경이 없음을 확인, (2) `demo/workspaces/insights/aidlc/spaces/default/intents/261006-dashboard-filters/` 상태 파일과 `intents.json` 줄, (3) 생성기에 그 항목만 쓰는 선택 필드(`reviewVerdicts`: 리뷰 판정 차례, `findings`: 지적 심각도 목록) 처리 — 이 처리 코드는 `rand()`를 부르지 않는다(부르면 그 뒤 값이 바뀜) — 와 항목(클론 둘, 두 번째에 `startOffsetHours` 약 17일 → 2026-10-24 무렵 완료, 리뷰 NOT-READY → READY, 지적 Major 1·Minor 2, 변경 요청 1번, costs true), (4) `npm run demo:audit`, (5) `git diff --exit-code -- demo/workspaces`로 기존 파일 차이 0 확인(새 파일만 untracked로 생김, 다르면 순서를 고침), (6) `demo/workspaces/{orders,insights}/aidlc/spaces/default/memory/project.md`(같은 학습 규칙 한 줄 + 각자 한 줄), (7) `demo/demo-guide.json` `reportPeriod`, (8) `npm run demo:audit:check`. 사람 연결: 새 클론 둘의 ID를 `demo/people-mapping.json`에서 insights의 기존 지어낸 사람 둘에 각각 잇는다(미확인 참여자 수가 바뀌지 않게 — U7 AC1.4.1 그대로, 이름 허용 목록 안). 이 파일 변경은 (8) 앞에 한다.
7. **C12·U4·U5·U7 더하기**: C12 `waitEntries`·`periodRunTotal`·`periodIntentTotal`·`runWaits` 내보내기(U4 시험 그대로 통과), U4 index.ts `Timeline` 타입 내보내기, U7 `loadDemoGuide`의 `reportPeriod`(U7 시험 그대로 + 새 경우 시험), `main.ts` 시간대 한 번 정하기(U4·U5에 넘김 — 값은 지금과 같은 Intl 기본값이라 결과 변화 없음).
8. **끝-끝 시험**: `tests/e2e/u8-reports-analytics/reports.spec.ts`. 시간 단언은 `CI=true`면 2배. 샘플 모드(`ATLAS_DEMO_SELF=off`): 메뉴 '보고' → 요약 탭이 샘플 기준 기간(2026-10-01~10-31)으로 1초 안에 보임, 완료 1 이상·조직 줄(AC5.2.1), 활동 없는 기간 → 빈 상태 문구·내보내기 비활성(AC5.2.2), [CSV]·[Markdown]·[PDF]·[PNG] 내려받기 — 파일 이름, CSV BOM·열 이름·total 줄, PDF `%PDF-`·PNG 시그니처, 내보내는 동안 CSP 위반 0·앱 밖 요청 0(AC5.3.1, AC5.3.2, NFR2.45), 병목·품질·조직 비교·규칙 확산 탭(AC5.5.1, AC5.6.1 NOT-READY·Major·Minor, AC5.7.1, AC5.8.1 '2개 스페이스'), 라이트·다크 axe 심각·중대 0. CSV 수식 막기(AC5.3.3)는 조직 이름이 고정 입력인 단위 시험에서 확인(샘플 조직 이름에 수식 글자를 넣지 않음). `beforeEach`·`afterEach`는 U2 끝-끝과 같이 샘플 모드로 되돌림. 내려받기는 Playwright `page.waitForEvent('download')`로 받아 `download.saveAs(testInfo.outputPath(파일 이름))`(`test-results/` 아래, 이미 `.gitignore`)로 저장한 뒤 읽는다. 앱 밖 요청 감시(`page.on('request')`)는 `data:`·`blob:`을 보지 못하므로 그쪽은 CSP 위반 감시가 유일한 검사다.
9. **기존 시험 고치기**(기대값만, 확인 수 유지 — 코드 생성의 첫 작업으로 `npm test`·`npm run test:e2e`를 돌려 확정하고 코드 생성 요약에 목록):
   - 새 인텐트로 인텐트·완료·감사 기록 수가 바뀌는 곳: U2 `demo-audit.test.ts`(DEMO_INTENTS 길이), `reread.test.ts`, `extras.test.ts`(규칙 줄 수 — 새 memory 파일), U1 `demo-data.test.ts`·`org-directory.test.ts`·`routes.test.ts`·`record-reader.test.ts`·`limit.test.ts`, U1 fake-api, 끝-끝 `skeleton.spec.ts`·`ingestion.spec.ts`(행 수), `hierarchy.spec.ts`(대시보드 카드).
   - U3: `dashboard.test.tsx`·`details.test.tsx`·`routes-hierarchy.test.ts`·`cache.test.ts`·`build.test.ts`·`assignments.test.ts`(insights 스페이스의 인텐트·참여자 수).
   - U4: 의사결정 수·찾기 결과·지적 처리 수(`search-slots.test.tsx` 등), 끝-끝 `decisions.spec.ts`(CSP 도우미 이동 포함).
   - U5: 샘플 합계($118.11 → 새 값), 순위, 모델·에이전트 비중(`money.test.ts` 등, 끝-끝 `cost.spec.ts`).
   - U6: 버전 분포·문서·플러그인 칸(insights에 하니스 폴더가 없으면 변화 없음 — 확인), `versions.test.ts`·`status.test.tsx`·`slots.test.tsx`·`versions-documents.test.tsx`, 끝-끝 `governance.spec.ts`.
   - U7: `scale.test.ts`(인텐트 수), 화면 도우미(`tests/u7-demo/web/helpers.ts`). 샘플 모드 대표 대상은 demo-guide.json 고정이라 바뀌지 않음(확인). `demo-guide.test.ts`는 그대로 통과해야 한다: `reportPeriod`는 `loadDemoGuide`의 반환 모양에 넣지 않고 별도 U7 입구 함수 `loadReportPeriod(appRoot, logger)`로 읽는다.
   - 클론 수가 바뀌는 크기 단언: U3 `demo-mapping.test.ts`(`known.size` 9 → 11, 미연결 클론 목록은 그대로 — 새 클론은 이어 둠), U2 `demo-audit.test.ts`(`first.size` 9 → 11, DEMO_INTENTS 길이).
   - 위 목록은 조사 기준(grep)이며, 코드 생성의 첫 작업에서 샘플 조각을 넣은 뒤 `npm test`와 `npm run test:e2e`를 **둘 다** 돌린 결과로 목록을 확정한다. `demo:audit:check` 통과가 조건이다.

## 관문 (U1~U7 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm run lint` | U8 경계 규칙, 라이브러리 import는 render.ts만 |
| `npm run demo:audit:check` | 새 항목 포함 차이 0 |
| `npm test` | U8 시험 포함 통과 + 전체 줄 80% + 경로 기준 다섯(기존 셋 + U8 둘) |
| `npm run test:e2e` | U1~U8 끝-끝 통과, axe 심각·중대 0, U8 내보내기 CSP 위반 0 |
| `npm run check:bundle` | markdown 그대로 + report-export 검사 |
| `npm run audit` | 새 의존 포함 높음 이상 0 |

## 비밀 값

없음. `permissions: contents: read` 유지.

## 배포와 되돌리기

U1~U7 그대로. 저장 데이터가 없다. 새 의존은 lock 파일로 고정되어 되돌리면 함께 돌아간다.

## 무료 실행 시간

U8 시험이 `verify` 하나를 약 1~2분 늘릴 것으로 본다(내보내기 네 형식, 탭 다섯, 라이트·다크 axe). 푸시당 약 21~29분(Node 22·24 두 개), 30번이면 약 870분으로 월 2,000분 안이다. 첫 실행 뒤 실측으로 다시 적는다.

## Assumptions & Open Questions

None.
