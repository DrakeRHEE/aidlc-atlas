<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07T21:38:00Z — [u18] Step 4(HeroMetricCard를 MetricCard 합성으로)는 U14가 이미 끝낸 상태였다(BR103.1). 이번에 한 일은 죽은 `.atlas-hero__value` CSS 제거와 BR118.2 소유 주석뿐이고, 일곱 상태·test id는 그대로다.
- 2026-11-07T21:52:00Z — [u18] IntentCostSlot 교체: 이 슬롯은 SummaryTab(U11)의 MetricCard value 안에서 그려지고 있었다(중첩). "MetricCard로 교체"의 실현은 안쪽의 `awsui-value-large` 직접 그림을 걷어내 바깥 MetricCard 틀 하나로 그리는 것 — MetricCard를 겹쳐 넣지 않았다. 값·test id 불변, 기존 시험 통과.
- 2026-11-07T21:52:00Z — [u18] unit prop(NumberSlots·CostSlots): 지금 값들은 '경과 4.1h (대기 1.6h)', '$6.28*', '의사결정 21 (사람) · AI 리뷰 16'처럼 단위가 값 문자열에 섞인 합성 문구라, 분리하면 보이는 글자가 바뀐다(BR118.4 위반). "단위 있는 값에만" 조건에 해당하는 곳이 없어 두 파일은 바꾸지 않았다. unit prop 자체는 U18 시험이 확인한다.
- 2026-11-07T21:38:00Z — [u18] 문턱값 도출: chromium(Open Sans bold, tabular-nums)에서 `$1,234,567.89` 실측 폭 184.06/157.77/131.47px(28/24/20px). 카드 가로 안쪽 여백은 0이라 W(F)=실측 올림+1px(플랫폼 허용 오차): W(28)=186, W(24)=159, W(20)=133. CSS 단계는 max-width 185px→24px, 158px→20px, 래퍼 min-inline-size 133px. 설계의 0.62em/자 추정(W(28)≈250)보다 실제 자폭이 좁았다 — 도출식이 기준이므로 실측값을 썼다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-07T21:38:00Z — [u18] NFR1.183 정적 검사: visual/ 전체에서 resize 리스너 0을 요구하지만 U14의 RelativeTime.tsx가 툴팁 닫기용 resize 리스너를 이미 정당하게 쓴다(카드 측정 훅 아님). 삭제 대신 그 한 파일로 고정(pin)하는 단언으로 좁혔다 — 새 사용이 생기면 실패한다. ResizeObserver 검사는 0건 그대로.
- 2026-11-07T21:38:00Z — [u18] 웹 spy 시험: Cloudscape Container(HeroMetricCard의 기존 틀, U10부터)가 내부적으로 resize 리스너 1개를 등록한다. MetricCard 단독은 0개를 단언하고, hero는 라이브러리 내부 1개 이하로 고정했다. ResizeObserver 미생성은 두 부품 모두 단언.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-07T23:10:00Z — [u18] 진입 묶음 순증가 +541B(708,092 → 708,633B, 한도 709,610B 유지). 목표 0B 이하는 미달 — 새 부품 2개 + ko·en 문구가 제거분을 넘었다. 한도 내이므로 코드 축소 대신 수치를 기록해 남은 단위의 여유 계획에 쓴다(NFR10.181의 규칙대로 강제 기준은 한도).
- 2026-11-07T22:50:00Z — [u18] 기능 명세 4절 표 밖에서 접힌 내용에 기대던 e2e 2건을 추가 이동(u5 cost.spec NFR1.47, u13 charts.spec NFR1.44 — 첫 화면 비용 카드 링크 클릭). 펼친 뒤 시간 측정을 시작해 측정 뜻을 유지했고, 단언 수는 늘었다(파일당 +2). 코드 요약 표에 더함.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-07T22:05:00Z — [u18] 시연 장면 1의 강조 이름(`u7.scene.1.highlight` = "조직 수 카드")은 BR115.4가 "장면 메시지는 그대로"라고 해 바꾸지 않았다. 강조 대상이 이제 카드가 아니라 요약 줄이라 이름과 실물이 어긋난다 — 문구 수정은 U7 몫인지 리뷰에서 판단 요청.
- 2026-11-07T22:05:00Z — [u18] 보고 화면 추세 줄(TrendLine)의 값 줄은 13자(최장 합격 값)보다 긴 문장형 값이라 NFR1.184의 잘림 없음 보장 범위 밖이다. 측정 시험은 13자 이하 값에만 (c)를 단언하고, 긴 값의 실제 넘침 여부는 e2e 실행 결과로 확인해 코드 요약에 적는다.
