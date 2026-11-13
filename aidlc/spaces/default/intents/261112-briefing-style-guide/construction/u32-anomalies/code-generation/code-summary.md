# 코드 요약 — u32-anomalies

> 입력: `code-generation-plan.md`(요청자 승인), `unit-test-instructions.md`, 기능 설계(`rules.md` BR321~BR329, `entities.md`, `functional-spec.md`, `frontend-components.md`), NFR 설계 여섯 문서(검토 뒤 고친 판), 인프라 설계 `cicd-pipeline.md` 3절, `inception/contract-design/contract-summary.md`(C48, C59, C60, C63).
> 방법은 test-after다. 층마다(데이터 모델 → 데이터 접근 → 판정 → API → 화면 → 빌드 설정) 먼저 구현하고, 같은 작업 단위 안에서 그 층의 시험을 쓰고 돌렸다.

## 1. 만든 것

| 층 | 파일 | 내용 |
|---|---|---|
| 계약 | `src/shared/contracts/anomalies.ts`(새), `index.ts` | C48 타입, 종류 8·심각도 3·대상 종류 4·읽기 상태 3 열거, `ANOMALY_REQUIRED_FIELDS`, `ANSWER_ITEMS_LIMIT = 500`. 기존 `*_REQUIRED_FIELDS`는 그대로 |
| 데이터 접근 | `src/server/record-reader/deferred-backlog.ts`(새, 순수), `extras.ts`(`readSpaceDecisionRows`), `types.ts`(`DecisionRow`, `SpaceRecord.decisionRows?`), `index.ts`(스페이스 읽기 한 줄, 행이 있을 때만 필드) | C60. 표 줄의 첫 칸만, "결정 필요" 행만, 강조·제어 문자 제거, 120자, `~2`/`~3` 행 키. 읽기는 `openInside` → `stat` → 64 KiB → limit+1 읽기 → 엄격 UTF-8, `cachedFile` |
| 고정 시각 | `src/server/u7-demo/featured.ts`(`loadAnomalyAsOf`), `index.ts` | demo-guide `anomalyAsOf`를 느슨하게 읽음. 잘못된 값은 `demo-guide-unreadable { reason: 'invalid-anomaly-as-of' }` 한 줄 |
| 판정 | `src/server/u11-briefing/anomalies/detect.ts`(새, 순수) | `ANOMALY_RULES` 표, 종류별 함수 여덟, 겹침(BR324.1), SHA-256 id, 정렬, 유일성 검사(`AnomalyIdCollisionError`), 좁은 타입 `DetectedTarget` |
| 범위 | `src/server/u11-briefing/anomalies/scope.ts`(새, 순수) | `indexOf`(bySpace·byIntent), `filterScope`, `readStateOf`(BR322.3 결정표), `countsOf`, `answerOf`(500줄 자르기) |
| API | `anomalies/service.ts`, `anomalies/routes.ts`, `u11-briefing/index.ts`(새), `src/server/main.ts` | `GET /api/v1/anomalies`. 닫힌 질의, 모든 답 no-store, 목록 키 `snapshotId|mappingVersion|dataMode|asOf`, 로그 넷 |
| 화면 진입 | `src/web/u11-briefing/{register.ts,boundary.tsx,messages.ts}` | 자리 셋 등록, LazyPlace 감싸개, 진입 문구 셋(`u11.anomalies.loading·failed·retry`) |
| 화면 청크 | `AnomalySlot·AnomalyList·AnomalyRow·AnomalyCount·EnableLink.tsx`, `part-messages.ts`, `use-anomalies.ts`, `app-path.ts` | 청크 `anomalies`. 5줄 + 모두 보기, 일부·읽지 못함·실패 상태, 개수 한 줄, 켜는 링크, `isAppPath` |
| 자리 주인 | `slots.tsx`(SLOT_OWNERS 셋), `SpaceDetailPage.tsx`, `Dashboard.tsx`, `SummaryTab.tsx` | `NumberSlot` 한 줄씩. u11을 가져오지 않음 |
| 빈 상태 | `app-shell/empty-states/empty-state-places.ts`, `empty-state-messages.ts` | 12번째 자리 `anomalies.none`(긍정 톤, 제목 "특이점 없음") — 아래 편차 2 |
| 데모 | `demo/demo-guide.json`(`anomalyAsOf`), `demo/workspaces/orders/aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`(새) | 지어낸 값만. 실명·이메일 없음 |
| 설정 | `vite.config.ts`(그룹 `anomalies`), `scripts/check-bundle.mjs`·`.d.mts`(`ANOMALIES_CHUNK`, 16,384B), `vitest.config.ts`, `eslint.config.js` | 아래 6절 |

## 2. 결정과 편차

NFR 설계가 기능 설계와 다른 점 셋(`logical-components.md` 4절)은 모두 NFR 설계대로 했다.

- 목록 키에 `mappingVersion`·`dataMode`를 넣었다(`memoKeyOf`). 서비스 시험이 mappingVersion이 바뀌면 다시 계산하는 것을 확인한다.
- 고정 시각은 U7 `loadAnomalyAsOf`가 읽고, main.ts가 Promise를 기다리지 않고 넘긴다. 서버 u11은 U7을 가져오지 않는다. ESLint가 막고, 경계 시험이 확인한다.
- ESLint 메시지는 41에서 47로 늘었다. 답의 `items`는 500줄까지이고 `total`·`counts`는 전체 값이다. 펼친 목록이 잘리면 안내 한 줄이 나온다.

계획에 없던 편차는 다섯이다.

1. **판정 입력의 지적 모양.** entities.md는 `openFindings`(이미 거른 목록)였다. 이 구현은 처분 전부(`findings: FindingFacts[]`, 시각·eventId·status 포함)를 받는다. "가장 늦은 처분이 이긴다"(BR321.7)는 순수 파일 안의 `openFindingsOf`가 정한다. 판정을 순수 파일에 모아 경로 목표 95% 시험으로 덮으려고 이렇게 했다. 원문만 남은 처분(`dispositionsRaw`)은 `raw:<eventId>` 지적 하나로 센다. 입력에서 `readState`는 뺐다. 읽기 상태는 판정 밖의 `readStateOf`가 정하기 때문이다(reliability-design.md 2절).
2. **빈 상태 자리 하나를 더했다.** 0건의 긍정 톤(BR326.2)을 U28 `LazyEmptyState`로 그리려면 자리 표에 자리가 있어야 한다. 그래서 `anomalies.none`(긍정, 자기 제목)을 12번째로 더했다. U28 시험 두 파일의 기대값을 바꿨고, 단언 수는 그대로다(4절). `empty-states` 청크는 1,937B에서 2,011B가 됐다(한도 4,096B).
3. **비용 특이점의 대상은 인텐트다.** performance-design.md 3절에는 비용이 스페이스 대상처럼 적혀 있다. 이 구현은 entities·BR327.2(상세 링크가 인텐트 요약 탭)를 따라 인텐트 대상으로 했다. 그래서 bySpace·byIntent 두 색인에 모두 든다.
4. **읽기 상태가 세는 문제.** 스냅샷 issues 가운데 작업공간 출처(플러그인 폴더 제외)의 것만 센다. `duplicate-project`·`duplicate-intent`는 읽기 실패가 아니라서 뺀다. 데모의 깨진 표본 플러그인(`demo:plugins`)은 작업공간 문제가 아니므로, 샘플 모드 조직 상태는 complete다.
5. **화면 세부.** 정한 내용은 다음과 같다.
   - "읽기 문제 보기" 링크는 `/settings`로 간다. 따로 된 읽기 문제 화면이 없어서 출처 목록으로 보낸다.
   - 대시보드 "팀 목록" 링크는 `/explore`로 간다.
   - 심각도 배지는 Cloudscape `Badge` 색을 쓴다. high는 `severity-high`, medium은 `severity-medium`, low(정보)는 `blue`, 모르는 값은 `grey`다. 의미 색 표(colors.ts)에 새 의미를 더하면 U28·U37 색 시험이 바뀌므로 Cloudscape 자체 색을 골랐다. 직접 CSS는 없다.
   - 상세 링크에는 `ariaLabel`("자세히 보기: 종류 - 대상")을 붙였다. 같은 링크 글자가 줄마다 다른 곳을 가리키지 않게 하려는 것이다.
   - 진입 감싸개는 처음부터 `BriefingPlace` 하나에 얇은 감싸개 셋을 둔 모양이다(줄이는 순서 1과 같은 형태). 흉내 측정이 600B 안이라 줄이는 순서는 쓰지 않았다.
   - 제목 120자 자르기는 119자 + "…"로 했다. entities의 "max 120"에 맞춘 것이다.

## 3. 측정

| 항목 | 전(U37 뒤) | 흉내(등록·감싸개·문구만) | 후 | 증가 |
|---|---|---|---|---|
| 진입, 로컬 Node 26 | 701,283B | 701,546B | 701,540B | +257B |
| 진입, Node 22 | 701,788B | 702,035B | 702,031B | **+243B**(몫 600B 안, 한도 709,610B까지 7,579B) |
| `anomalies` 청크 | — | — | 3,276B(Node 26) / 3,294B(Node 22), 파일 1개 | 한도 16,384B |

perf 중앙값은 로컬 Node 26에서 잰 값이다. 예열 1회 뒤 5회의 중앙값이고, 한도는 CI에서 2배다.

| 측정 | 값 | 한도 |
|---|---|---|
| 조직 cold / warm | 29.5ms / 0.2ms | 1,000 / 300ms |
| 스페이스 cold / warm | 28.7ms / 0.0ms | 1,000 / 300ms |
| 인텐트 cold / warm | 28.3ms / 0.0ms | 1,000 / 300ms |
| 판정만, 1,000 / 2,000 인텐트 | 7.7ms / 13.8ms(비 1.79) | 2,000은 100ms, 비 2.5 |
| 조직 답 | items 500 / total 2,194, 235,009B | 500줄, 1 MB |
| 맨 첫 요청(목록 없음) | 40.8ms | 로그만 |

perf 세계의 종류별 수는 다음과 같다. 체류 632, 결정 대기 704, 긴 대기 455, 반복 R 148, 추적 121, 실명 없는 승인 51, 지적 49, 비용 34다. 여덟 종류가 모두 0이 아니다. 문은 미리 준비한 상태로 답하므로, 실제 U4 시간선 만들기는 재는 구간에 들지 않는다(설계 5절).

경로 커버리지는 `npx vitest run --coverage --project server tests/u32-anomalies` 한 번으로 쟀다. 이 단위 시험만으로 `src/server/u11-briefing/anomalies/detect.ts`와 `src/server/record-reader/deferred-backlog.ts` 둘 다 줄 100%다. 단위 한정 실행은 전체 80% 임계값에서만 실패하는데(22.98%), 시험은 모두 통과했으므로 시험 실패가 아니다.

`npm run verify`는 끝까지 통과했다.

- 린트·형식, 타입 검사 세 tsconfig, 샘플 감사 기록 검사가 통과했다.
- 단위·통합: 390파일 2,415개 통과, 줄 커버리지 97.14%(14,742/15,175). 기준선은 2,302개·97.05%였다.
- e2e: 172개 통과. 기준선 165개에 이 단위 7개가 더해졌다.
- 묶음 검사가 통과했고, 진입 금지 문자열 2개는 0건이다.

새 시험은 113개다. server 92, web 16, perf 5이고, 2,415 − 2,302와 같다. 기존 시험 수는 그대로다.

## 4. 기존 시험의 기대값 변경 (단언 수 유지)

| 시험 파일 | 바뀐 것 | 까닭 | `expect(` 전 → 후 |
|---|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` | `toHaveLength(53)` → 55, 시험 이름 | PATH_TARGETS 두 줄 추가 | 84 → 84 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 가짜 빌드 세계에 `anomalies` 청크·dynamic entry, "unreached" 목록에 같은 entry | CHART_CHUNKS에 새 청크. 단언 값은 그대로 | 17 → 17 |
| `tests/u28-visual-polish/server/empty-state-places.test.ts` | 자리 목록 +`anomalies.none`, 크기 11 → 12, 긍정 목록 +1, 자기 제목 목록 +1 | 편차 2 | 17 → 17 |
| `tests/u28-visual-polish/server/empty-state-messages.test.ts` | 필요한 키 수 15 → 17 | 편차 2(제목 + 설명) | 11 → 11 |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 등록 목록에 `u11-briefing`(u10 뒤) | 새 등록 파일 | 24 → 24 |

계획 표의 나머지 다섯 파일(U19·U24·U25·U28 check-bundle-empty·U37)은 바꾸지 않았다. 각 시험이 자기 청크 이름으로 오류를 걸러서 영향이 없었다. 기준선 수도 다시 셌는데 계획 표와 같았다(9·7·14·16·15). 화면 배치 시험(대시보드·팀 상세·요약 탭 e2e와 web)은 자리가 생겼어도 녹색이라 고치지 않았다.

## 5. 데모 파일 영향

- `orders`의 deferred-backlog 파일은 U6 문서 목록에 세어지지 않는다. 그 목록은 documentkb `index.json`만 읽는다. 읽기 문제 수, 스페이스·인텐트 수, `fileStats` 단언도 바뀌지 않았다. 확인한 묶음은 u1·u2·u3·u6·u7·u8·u15이고, 634개가 통과했다.
- `anomalyAsOf`가 더해져도 `loadDemoGuide`와 `parseReportPeriod`의 결과는 그대로다.
- 샘플 모드(이 저장소 제외)의 조직 특이점은 9건이다. 높음 4, 주의 5이고, 내용은 체류 4·게이트 1·실명 없는 승인 3·결정 필요 행 1이다. orders 팀 상세에는 2건이 보인다. 게이트(약 469시간, 높음)와 "내보내기 파일 보관 기간"(주의)이다. 메모 칸 글자는 답에 0건이다.
- 이 저장소 자신(demo:self)의 deferred-backlog에서는 "결정 필요" 2행을 읽는다(AC1.4.3). 늘어나는 기록이라 e2e에서는 수를 단언하지 않는다.

## 6. 설정 숫자

- perf 파일: 6 → 7. `tests/u32-anomalies/server/perf/**`를 perf include와 server exclude 둘 다에 넣었다. `vitest list --project server`에는 없고 `--project perf`에는 있음을 확인했다.
- 경계 메시지: 41 → 47(`message:` 개수, 경계 시험도 47을 단언한다).

  | 상수 | 붙은 곳 |
  |---|---|
  | `u11Whole` | 서버 앞 단위 블록 아홉과 U23 블록 |
  | `u11ServerWhole` | 웹 공용 패턴, U8·U13 웹 블록 |
  | `u11WebWhole` | 웹 공용 패턴(web-u2도 막힘), U8·U13 웹 블록 |
  | `u11ScreenBoundary` | `src/web/u11-briefing/**` |
  | `u11Globals`(`u11ReadOnlyMessage`) | `src/server/u11-briefing/**` |
  | `u11PureSelectors`의 performance(`u11PureMessage`) | `anomalies/detect.ts`(Date.now·new Date()·performance) |

- PATH_TARGETS: 53 → 55.

## 7. 범위 밖

- AC1.3.2(꺼짐일 때 가짜 클라이언트 호출 0)는 U33이 확인한다. 이 단위에는 모델 클라이언트가 없다.
- `stale`은 늘 false다. U31(C57)이 채운다.
- `/settings#briefing`의 대상 부분은 U35가 만든다. 그 전에는 설정 화면 맨 위로 간다.
- web-u2의 u11 예외 블록은 U35·U36이 더한다.
- `ci.yml`은 손대지 않았다(9514f8e에서 이미 바뀜).
- 첫 푸시 뒤 verify 구간별 시간을 나눠 deferred-backlog 표에 올리는 일은 커밋·푸시와 함께 지휘자가 한다(계획 Step 15, cicd-pipeline.md 2절).

## 8. 작업 중 메모

- Prettier(프로젝트 형식 도구)는 이 단위가 만들거나 고친 파일(`eslint.config.js` 포함 26개)에만 `--write`로 적용했다. `eslint.config.js`에서 바뀐 것은 이 단위가 더한 줄뿐이다(삽입만).
- 임시 파일은 둘 다 지웠다(`tests/u32-anomalies/server/zz-scratch.test.ts`, verify 출력 파일 `.aidlc-verify.log`).
- web 시험 하나가 한 번 흔들렸다. 불러오는 중 줄이 같은 testid를 써서, 답이 오기 전 글자를 읽은 경쟁이었다. 답의 글자로 기다리도록 고쳤다. 기대값과 단언 수는 그대로다.
