<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07T21:38:00Z — [u18] Step 4(HeroMetricCard를 MetricCard 합성으로)는 U14가 이미 끝낸 상태였다(BR103.1). 이번에 한 일은 죽은 `.atlas-hero__value` CSS 제거와 BR118.2 소유 주석뿐이고, 일곱 상태·test id는 그대로다.
- 2026-11-07T21:52:00Z — [u18] IntentCostSlot 교체: 이 슬롯은 SummaryTab(U11)의 MetricCard value 안에서 그려지고 있었다(중첩). "MetricCard로 교체"의 실현은 안쪽의 `awsui-value-large` 직접 그림을 걷어내 바깥 MetricCard 틀 하나로 그리는 것 — MetricCard를 겹쳐 넣지 않았다. 값·test id 불변, 기존 시험 통과.
- 2026-11-07T21:52:00Z — [u18] unit prop(NumberSlots·CostSlots): 지금 값들은 '경과 4.1h (대기 1.6h)', '$6.28*', '의사결정 21 (사람) · AI 리뷰 16'처럼 단위가 값 문자열에 섞인 합성 문구라, 분리하면 보이는 글자가 바뀐다(BR118.4 위반). "단위 있는 값에만" 조건에 해당하는 곳이 없어 두 파일은 바꾸지 않았다. unit prop 자체는 U18 시험이 확인한다.
- 2026-11-07T21:38:00Z — [u18] 문턱값 도출: chromium(Open Sans bold, tabular-nums)에서 `$1,234,567.89` 실측 폭 184.06/157.77/131.47px(28/24/20px). 카드 가로 안쪽 여백은 0이라 W(F)=실측 올림+1px(플랫폼 허용 오차): W(28)=186, W(24)=159, W(20)=133. CSS 단계는 max-width 185px→24px, 158px→20px, 래퍼 min-inline-size 133px. 설계의 0.62em/자 추정(W(28)≈250)보다 실제 자폭이 좁았다 — 도출식이 기준이므로 실측값을 썼다.

- 2026-11-08T00:35:00Z — [u19] 패널 머리의 동적 이름("프로젝트 · orders")은 C36 등록 필드를 늘리지 않고(계약: id·useAvailable·switchLabel만) 앱 틀의 setTitle(owner, title)로 해결했다 — ExplorerPage가 자기 owner id로 제목을 써 넣고, 앱 틀은 titles[activeOwner] ?? t(header)로 그린다. aria-live 한 줄도 같은 글자를 쓴다(FD의 "패널: <대상 이름> 상세" 예시는 "패널: 프로젝트 · orders" 꼴로 실현 — 수준·이름이 다 들어가 뜻이 같다).
- 2026-11-08T00:35:00Z — [u19] Cloudscape SplitPanel에는 머리 action 자리가 없어 전환 버튼은 패널 내용 맨 위(`shell-panel-switch`)에 그린다 — 시각적으로 머리 바로 아래, 키보드 Tab 순서의 첫 요소.
- 2026-11-08T00:35:00Z — [u19] aria-live 영역(PanelLiveRegion)은 ShellLayout이 아니라 App에 한 번 마운트한다 — 장면 이동마다 레이아웃이 리마운트돼도 같은 글자를 다시 알리지 않도록(BR121.3 "1회").
- 2026-11-08T00:35:00Z — [u19] 조직 수준 패널에는 전체 상세 링크가 없다 — BR119.4가 기존 세 주소(/projects·/spaces·/intents)만 명시하고 조직 상세 화면이 없기 때문(FD 2절 각주와 일치).

- 2026-11-08T01:30:00Z — [u20] 요약 줄의 not-yet 변형(`u9.summary.textNotYet`)은 tree-model.ts의 summaryText를 고치지 않고 TraceSummaryLine 안에서 분기했다 — tree-model.ts는 [u9-traceability] 소유의 95% 경로라, U20 분기를 넣으면 u9 단독 실행이 그 경로 95%를 자기 시험만으로 못 지킬 수 있다(team.md 소유 단위 규칙).
- 2026-11-08T01:30:00Z — [u20] 경로 술어는 unit 마디의 `.`·`..`도 거부한다 — 보안 설계의 적대 입력 목록(`../` 조각)을 한 단계 넓힌 방어적 확장(실제 입력은 listTrace의 posix.join 경로뿐).
- 2026-11-08T01:30:00Z — [u20] FD 4절 "샘플 모드 값 시험(목록·데모)" 행을 확인한 결과, `261020-refund-automation` 목록 줄의 비율·끊김 **표시**를 단언하던 기존 시험은 없었다(demo-trace-data.test.ts는 파일 무결성만 단언) — 갱신할 기대값이 없었고, 새 not-yet 표시는 U20 e2e가 단언한다.
- 2026-11-08T01:30:00Z — [u20] 펼침 토글은 Cloudscape Button 대신 네이티브 `<button>`으로 그렸다 — `aria-controls`를 펼친 줄에만 다는 제어가 필요하고 Enter·Space가 네이티브 의미로 보장된다. 줄 클릭도 토글이므로 토글 자체 클릭은 stopPropagation으로 한 번만 토글되게 했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-08 — [u17] 코드 검토(READY, Major 0·Minor 1) 반영: `TimelineIntent.pluginNodes`가 선택 필드로 구현된 것을 엔터티 문서 표현과 맞춤(R-1). 빌더의 설계 이탈 1건은 사실 정정으로 수용 — 관측 설계가 고른 `colorChartsPaletteCategorical10`이 이미 `MODEL_AGENT_COLORS[3]`라 "한 범위 한 토큰" 단언이 깨지므로 같은 주황 계열의 미사용 `Categorical25`로 대체(검토자가 코드로 확인). ⬢는 배지 부품이 품고 있어 행에 따로 그리지 않음.
- 2026-11-07T21:38:00Z — [u18] NFR1.183 정적 검사: visual/ 전체에서 resize 리스너 0을 요구하지만 U14의 RelativeTime.tsx가 툴팁 닫기용 resize 리스너를 이미 정당하게 쓴다(카드 측정 훅 아님). 삭제 대신 그 한 파일로 고정(pin)하는 단언으로 좁혔다 — 새 사용이 생기면 실패한다. ResizeObserver 검사는 0건 그대로.
- 2026-11-07T21:38:00Z — [u18] 웹 spy 시험: Cloudscape Container(HeroMetricCard의 기존 틀, U10부터)가 내부적으로 resize 리스너 1개를 등록한다. MetricCard 단독은 0개를 단언하고, hero는 라이브러리 내부 1개 이하로 고정했다. ResizeObserver 미생성은 두 부품 모두 단언.

- 2026-11-08T00:36:00Z — [u19] 보안 설계의 "새 CSS는 기존 스타일시트에만"에서 u1에는 기존 CSS 파일이 없어 새 정적 파일 `src/web/u1-walking-skeleton/u1.css`를 만들었다 — 규칙의 뜻(동적 `<style>`·style 속성 금지)은 그대로 지켰고, 커밋된 정적 시트다.
- 2026-11-08T00:36:00Z — [u19] 기존 본문의 프로젝트·팀 상세 링크(DetailLinks)는 패널의 [전체 상세 보기]로 옮기며 제거했다 — FD frontend-components의 "기존 explorer-*-detail-link 유지"대로 testid는 패널 링크가 그대로 이어받아 u3 e2e가 계속 성립한다.
- 2026-11-08T00:36:00Z — [u19] 트리 로드 실패의 자리 오류+다시 시도(logical-components 실패 격리 행)는 계획 Step 6 목록에는 없지만 설계 문서 명시여서 구현했다(`explorer-tree-failed`·`explorer-tree-retry`).
- 2026-11-08T01:25:00Z — [u19] **탐색 화면을 지연 라우트로 전환** (performance-design "ExplorerPage 골격은 진입에 남음" 전제와 다름): 역할 제거(-약 0.7KB)가 마스터-디테일 골격 추가(+약 2.5KB)를 상쇄하지 못해 최종 실측 진입이 711,447B로 한도(709,610B)를 1,837B 초과했다. NFR10.191의 강제 기준은 한도이고 한도·커버리지·시간 기준은 올릴 수 없으므로, U9가 이미 쓰는 지연 라우트 방식(register.ts의 React.lazy + Suspense)으로 탐색 화면을 옮겼다 — 등록·공유 저장(useAvailable)·패널 경계는 진입에 남아 C36 동작과 explorer-panel 청크 검사("진입의 import()로 도달")는 그대로 성립한다. 결과 진입 704,598B (순증가 **-4,035B**, 한도 여유 5,012B). 이 전환으로 지연 마운트에 기대던 기존 시험 3곳을 findBy로 바꿨다(값·단언 수 유지, guide.test 시작 헬퍼·highlight.test 시작 클릭·app-shell.test 데이터 모드 줄 — /status 보류 전제는 유지).

- 2026-11-08T01:32:00Z — [u20] 쪽(페이지) 이동 시 펼침을 접는다 — 계획에 명시되지 않은 소소한 추가. 영역이 다른 쪽의 보이지 않는 줄을 가리키지 않게 하기 위함이고, 선택 상태는 화면 상태뿐이라는 규칙(NFR5.201)은 그대로다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u21] 코드 검토(READY, Major 0·Minor 2) 반영: 단언 계수 규칙을 코드 요약에 명시(R-1 — 증감은 양쪽 0), 청크 한도 4,096B 확정 근거를 NFR 설계에도 기록(R-2 — 새 청크의 첫 확정이라 한도 낮추기 금지와 무관). 기준선 측정이 유효했음: 900px에서 표는 이미 정상이었고 실제 문제는 시작 버튼 두 줄 꺾임과 사이드바 펼침뿐. U19 900×900은 사이드바 접힘으로 분할 패널이 옆으로 열리게 되어 배치 단언을 규칙대로 교체, U18은 그대로 통과. 바뀐 화면 7곳 콘솔 경고 0건.
- 2026-11-08 — [u16] 코드 검토(READY, Major 0·Minor 5) 반영: 지연 메모 슬롯이 거절된 약속을 남기지 않게 고치고 회귀 시험 1개 추가(m-2), 단언 수 표에 계수 규칙 한 줄(m-4). 표 칸의 "켜짐(선택 없음=전부)" 괄호를 펼친 근거 줄로 옮긴 것은 상호작용 명세와 달라 체크포인트에서 요청자에게 알린다(m-1). 청크 한도는 설계값 유지(m-3), U9 규모 시험 perf 이동은 verify의 95% 29곳 통과로 확인(m-5).
- 2026-11-07T23:10:00Z — [u18] 진입 묶음 순증가 +541B(708,092 → 708,633B, 한도 709,610B 유지). 목표 0B 이하는 미달 — 새 부품 2개 + ko·en 문구가 제거분을 넘었다. 한도 내이므로 코드 축소 대신 수치를 기록해 남은 단위의 여유 계획에 쓴다(NFR10.181의 규칙대로 강제 기준은 한도).
- 2026-11-07T22:50:00Z — [u18] 기능 명세 4절 표 밖에서 접힌 내용에 기대던 e2e 2건을 추가 이동(u5 cost.spec NFR1.47, u13 charts.spec NFR1.44 — 첫 화면 비용 카드 링크 클릭). 펼친 뒤 시간 측정을 시작해 측정 뜻을 유지했고, 단언 수는 늘었다(파일당 +2). 코드 요약 표에 더함.

- 2026-11-08T00:37:00Z — [u19] 중간 실측(앱 틀 확장 뒤, 역할 제거 전): 진입 709,258B gzip (+625B, 한도 709,610B — 여유 352B). 역할 제거분이 패널 골격 추가분을 상쇄해야 한다 — 최종 실측은 Step 12.
- 2026-11-08T01:45:00Z — [u19] 최종: `npm run verify` 통과(단위 1,602, 끝-끝 110, 커버리지 80%+경로별 95% 27곳). 진입 704,598B(순증가 -4,035B), explorer-panel 경로 2,739B(한도 30,720B). 전체 부하에서 기존 U9 시간 시험(trace-scale)이 한 번 3% 흔들렸으나(5,141ms/5,000ms) 단독·재실행 통과 — U19는 서버 무변경이라 비관련; CI에서 반복되면 team.md 안정화 규칙 대상.

- 2026-11-08T01:35:00Z — [u20] 최종: `npm run verify` 통과(단위 1,633, 끝-끝 115, 전체 커버리지 96.63%·경로별 95% 28곳). 진입 704,860B(순증가 **+262B**, 목표 +1,000B 이하 충족, 한도 여유 4,750B). `trace-scale` 단독 prebuildMs 전 2,840.9ms → 후 2,943.3ms(+3.6%, 잡음 수준 — 한도·배수 불변).
- 2026-11-08T01:35:00Z — [u20] 전체 부하 1차 verify에서 trace-scale 2건이 크게 흔들림(prebuild 11,921ms/5,000ms, rebuild 2,201ms/1,000ms) — 단독 통과, 전체 재실행 통과(prebuild 4,011.4ms). U20이 더한 동시 서버 시험(201파일 상한 fixture 포함)이 경합을 키웠을 수 있다. 한도는 올리지 않았고, CI에서 반복되면 team.md 안정화 규칙(측정 격리 — U15의 perf 그룹 방식)으로 별도 fix-forward 커밋.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-07T22:05:00Z — [u18] 시연 장면 1의 강조 이름(`u7.scene.1.highlight` = "조직 수 카드")은 BR115.4가 "장면 메시지는 그대로"라고 해 바꾸지 않았다. 강조 대상이 이제 카드가 아니라 요약 줄이라 이름과 실물이 어긋난다 — 문구 수정은 U7 몫인지 리뷰에서 판단 요청.
- 2026-11-07T22:05:00Z — [u18] 보고 화면 추세 줄(TrendLine)의 값 줄은 13자(최장 합격 값)보다 긴 문장형 값이라 NFR1.184의 잘림 없음 보장 범위 밖이다. 측정 시험은 13자 이하 값에만 (c)를 단언하고, 긴 값의 실제 넘침 여부는 e2e 실행 결과로 확인해 코드 요약에 적는다.

- 2026-11-08T01:36:00Z — [u20] trace-scale의 전체 부하 흔들림이 GitHub Actions에서도 반복되는지 지켜볼 것 — 반복되면 측정 격리(U15 perf 그룹 방식)로 안정화하는 별도 fix-forward 커밋을 리뷰에 올린다(한도 불변).
