# 기술 선택과 그 밖의 비기능 요구 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/functional-design/{functional-spec,rules,frontend-components}.md`(고친 판), `nfr-requirements-questions.md`(Q1 A), `inception/requirements-analysis/requirements.md`(NFR4·NFR5·NFR6·NFR7·NFR9·NFR11·NFR12), 코드 지식 베이스 `technology-stack.md`, `vitest.config.ts`(PATH_TARGETS 69, perf 9파일), `eslint.config.js`(경계 메시지 52), U30 `LazyPlace`, U37 `LazyDecisionGraph`, U38 부품(`MetricCard`, `TableViewToggle`, `TintedBadge`), CI 시간(U39 푸시 실행 43784589617: verify Node 22 13분 01초·Node 24 18분 10초, e2e Node 22 15분 55초·Node 24 15분 30초).

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 간트 지연 불러오기 | 고정 경로 `import()` + app-shell `LazyPlace`(U30) | Q1 A, U37 `LazyDecisionGraph` 선례. 새 의존 없음 |
| 새 청크 이름 | `gantt`(vite 청크 목록과 check-bundle에 손으로 더함) | 팀 관행(지연 청크 목록은 손으로 늘림) |
| KPI 줄 배치 | Cloudscape `ColumnLayout variant="text-grid"` + `minColumnWidth` | BR402.1, 새 CSS 없이 줄넘김 |
| 확장 아이콘 | Cloudscape `Icon` `caret-down-filled`/`caret-right-filled` | BR403.3, 새 아이콘 팩 없음 |
| 피드 머리 굵기 | Cloudscape `Box fontWeight="normal"` | BR404.4, 직접 굵기 CSS 없음 |
| 표로 보기 | U38 `TableViewToggle` | SG-36, 목업 Q4 A |
| 개수 칩 | U38 `TintedBadge` | SG-38 |
| 페이즈 맞춤 | app-shell 순수 파일 `visual/phase-progress.ts` | U1이 U4를 가져올 수 없는 경계, 맞춤 코드 한 벌 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR4.401 | 새 문구는 모두 ko·en 쌍이고, 그 단위의 접두사(`u1.`, `u4.`, `u9.`, `u10.`)를 따른다. 지우는 문구 키(`u4.hours.elapsed`의 "(대기 …)" 꼴, 간트 "표 숨기기", 그래프 SegmentedControl 두 낱말, 사용처가 남지 않은 `u9.summary.*`)는 두 언어에서 함께 지운다. | 문구 쌍 시험(각 단위의 기존 쌍 시험에 더함) |
| NFR5.401 | 숫자의 값·뜻·계산과 API 응답 모양은 바뀌지 않는다. 경과·대기·비용·사람 결정·참여자·지렛대·추적 네 값·버전 글자, 간트 묶음 순서·`stageCount`·경과 합, 그래프 점·대기 구간이 그대로다. 기존 시험의 기대값이 바뀌면 이유를 적고 단언 수를 유지한다. 대상은 functional-spec.md 5절 표다(머리 10파일, 요약·지렛대·추적 13파일 등). 맞춤 함수를 옮겨도 U17 `gantt-groups.test.ts`는 기대값 그대로 녹색이다. | 코드 요약의 전/후 표(파일별 `expect(` 수) |
| NFR6.401 | 실패에 안전하다. 간트 청크를 받지 못하면 타임라인 탭의 그 자리만 실패 글자와 [다시 시도]를 보이고, 다른 탭과 머리는 그대로다(U37 그래프 자리와 같음). 지렛대·추적 칸 하나가 실패하면 그 칸만 "—"와 실패 글자 + [다시 시도]이고, 다른 칸은 그대로다(BR402.7). `phaseProgress`에 다섯 밖 이름이나 모르는 상태가 오면 그 항목만 버리거나 대기로 그린다(오류 없음). | 화면 시험(각 실패 주입) |
| NFR9.401 | 줄 커버리지 80%, 경로 목표 95%다. 새 순수 파일 `src/web/app-shell/visual/phase-progress.ts`를 경로 목표에 더하고 이 단위가 소유한다(PATH_TARGETS 69 → 70). U4 `gantt-groups.ts`는 U17 소유로 이미 경로 목표에 있다(`vitest.config.ts` 98행 근처). 맞춤 분기를 `phase-progress.ts`로 옮긴 뒤에도 U17 단독 실행에서 95% 이상이고, 그 값을 코드 요약에 적는다. 그래프 눈금 꼴·겹침 판정을 `layout.ts` 또는 새 순수 파일에 두면 그 경로의 지금 목표를 지킨다(새 파일이면 NFR Design이 목표에 넣을지 정함). 고치는 공유 경로는 소유 단위 실행에서 기존 목표를 지킨다. 새 청크 줄과 경로 목표 한 줄이 기존 시험의 기대값에 닿는지 확인한다. 대상은 `tests/u37-style-foundation/server/check-bundle-graph.test.ts`, `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u10-visual-kit/server/vitest-config.test.ts`(PATH_TARGETS 개수)다. | `npx vitest run --coverage tests/u40-screens-intent-detail`, `npx vitest run --coverage tests/u17-gantt-plugin-stages`, 소유 단위 한정 실행 |
| NFR9.402 | 시험의 양과 종류는 Standard다. 새 e2e는 한 명세 안에서 한다. 불러오기 약 10회(머리 높이 1440, KPI 폭 1440·900, 칸 상태 가짜 응답 둘, 간트, 그래프, 조직 탐색 상세 판, 불러오는 중 한 번) × 약 2초 + axe 11회 × 약 2.5초 + 재기·키보드 약 10초로 어림 약 58초다. 이 단위의 새 시험이 CI의 두 작업(verify, e2e) 가운데 어느 쪽도 1분 넘게 늘리지 않는다. 기준은 U39 푸시(실행 43784589617)의 Vitest Duration과 e2e 시간이다. 판정은 새 시험 시간의 합으로 한다(작업 전체 시간은 실행마다 흔들림). 어림이 1분을 넘으면 기준을 고치지 않고 명세를 나눈다. | `npm run verify`, CI 시간(코드 요약 어림 → 푸시 뒤 실측) |
| NFR9.403 | 타임라인 탭을 여는 기존 e2e·화면 시험은 청크를 받는 동안을 기다린다. 기다림은 보이는 요소를 찾는 Playwright 자동 기다림과 Testing Library `findBy*`로 하고, 고정 시간 기다림이나 시간 한도 올리기를 쓰지 않는다. 어느 파일도 단언 수를 줄이지 않는다(팀 관행). 영향받는 시험은 다음과 같다(검토가 찾음, 코드 생성 첫머리에 다시 확인). 화면 시험은 `tests/u11-intent-detail/web/{detail-tabs,gantt,router-guard}.test.tsx`, `tests/u17-gantt-plugin-stages/web/gantt-plugin-stages.test.tsx`, `tests/u4-decisions-time/web/detail.test.tsx`, `tests/u7-demo/web/highlight.test.tsx`, `tests/u32-anomalies/web/app-path.test.tsx`다. e2e는 `tests/e2e/{u11-intent-detail/detail-tabs,u17-gantt-plugin-stages/gantt,u4-decisions-time/decisions,u46-empty-states/empty-states,u21-polish-spread/spread-polish,u32-anomalies/anomalies,u7-demo/demo}.spec.ts`다. `GanttTimeline`을 직접 그리는 시험(`tests/u46-empty-states/web/intent-detail.test.tsx` 등)은 영향이 없다. 시연 장면 6(`scenes.ts`의 `[data-testid="u4-timeline"]` 강조)은 강조 쪽이 요소가 나타나기를 기다리므로 그대로 맞다. 청크를 받지 못하면 강조 대상이 없어 지금 장면 규칙("강조할 곳을 찾지 못함", `onMissing`)을 따른다. 이 경로를 화면 시험 하나로 확인한다. 처리 방법은 코드 요약의 이동표에 적는다. | 기존 시험 녹색, 코드 요약 이동표, 화면 시험(장면 6 청크 실패) |
| NFR11.401 | 경계 그대로다. U1은 app-shell만 가져온다. U4는 U9·U10·U6을 가져오지 않는다(자리로 받음). app-shell은 어느 단위도 가져오지 않는다. 새 ESLint 경계는 없다(메시지 52 그대로). | 린트, 기존 경계 시험 |
| NFR12.401 | 이 단위는 측정과 기록을 코드 요약에 남긴다. 측정은 진입 전/후, `gantt` 청크 바이트, 머리 카드 높이 기준선과 새 높이, 1440·900px KPI 칸 폭이다. 기록은 기대값 이동표와 다섯 밖 페이즈 이름 확인 결과다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR10(비용 통제): 바깥 호출이 없다.
- 서버 쪽 NFR1·NFR6(서버 시간·서버 신뢰성): 서버를 바꾸지 않는다.
