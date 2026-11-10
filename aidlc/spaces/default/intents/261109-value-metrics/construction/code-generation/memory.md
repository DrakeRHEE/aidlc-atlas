<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-10T03:10:00Z — [unit u26-trace-before] 구현은 승인 규칙(BR241~243) 그대로. 검토 Minor 2건(전체 issues 파생의 통합 고정 시험, traceability 대상 보강)은 판정 기록 전에 반영. 실측(Step 10): 두 실측 사례 모두 코드 생성 추적 파일 보유 → traced 유지, 읽기 문제 0건 — R-11 요구 충돌로 요청자 판단 대기.
- 2026-11-10T04:55:00Z — [unit u27-feed-graph] 승인 규칙(BR251~253) 그대로 구현. 검토 Minor 3건(포커스-호버 툴팁 복원 수정+시험, room 잔재·라틴 슬러그 측정 범위 기록) 판정 전 반영. 진입 묶음 +1,227B(몫 +1,500B 안, 여유 4,663B).
- 2026-11-10T13:45:00Z — [unit u25-report-chips] 승인 규칙(BR231~235) 그대로 구현 — 히어로 응답 `delta`(56일 앞 같은 시점 비교 창, 비율 pp·비용 상대 %), 보고 좋은 방향, 보고 카드 현재 값 + 보조 줄 칩, 히어로 칩 지연 묶음 `delta-chip`(913B). 진입 708,281B(+831B, 몫 +1,200B 안), 히어로 16주 세계 215ms/23.8ms(한도 500/200), 카드 높이 히어로 132px·보고 142px. 검토 READY Minor 3건(C43 가져오기 경로 규칙, 거르기 기준 문장, 기존 히어로 시간 시험 여유)을 판정 전 문서에 반영.
- 2026-11-10T09:30:00Z — [unit u24-value-dashboard] 승인 규칙(BR221~228) 그대로 구현 — 부품 6개 지연 분리 + 오류 경계, C42 자리 4개(scale-row는 C42 확장으로 기록). 검토 Minor 3건(basis 라벨 두 출처 판정·죽은 매개변수 제거, 요청 실패 재시도 버튼, axe 측정 시점 표현) 판정 전 반영, 남은 묶음 여유 2,187B는 U25 +1,200B·U28 +600B·U29 +200B로 NFR10.241에 배분. 진입 묶음 707,450B(+2,485B, 몫 +2,500B 안), value-insights 청크 7,310B.
- 2026-11-10T01:30:00Z — (u23-value-server) C44 접점은 `ValueMetrics.coreMetrics()`로 구현 — 히어로와 같은 창·같은 계산·같은 시간 상수. 보증 카드의 조직 범위 기간은 ① 8주(히어로와 동일), ②③④ 누적으로 확정하고 계약 상수 `ASSURANCE_ORG_PERIODS`에 명시(검토 R-04 대응).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-11T02:30:00Z — [unit u28-visual-polish] 첫 시도는 Step 2에서 멈췄다(범주 40 라이트 `#cc5f21` = 상태 Medium). 요청자 결정으로 NFR 요구부터 다시 열어 8색을 다시 골랐고(Q2 A), 계획을 다시 승인받아 다시 만들었다. 지연 빈 상태는 설계한 `React.lazy`+Suspense 대신 이펙트 `import()`+state 방식으로 바꿨다. Suspense가 화면 첫 렌더를 다시 돌려 U21 `shell-width` 시험("폭은 한 번만 읽는다")을 깨뜨렸기 때문이다. 설계 문서에도 주석을 달았다. 진입 묶음이 U28 몫(+600B)을 넘어 U25가 덜 쓴 369B를 썼다(709,213B/709,250B). 개발 중 `npx tsx`를 한 번 받아 쓰고 verify 로그를 기록 폴더에 임시로 썼다가 지운 것은 지침 밖이라 기록한다. 코드 리뷰 READY의 Minor 4건(재마운트 깜빡임 캐시, 언마운트 시험·실패 캐시 한계, 설계 문서 주석, 결정 찾기 설명 단언)은 판정 기록 전에 반영했다.
- 2026-11-10T13:45:00Z — [unit u25-report-chips] 계획한 `delta-chip` 그룹만으로는 지연 분리가 성립하지 않았다(진입 708,821B, 몫 171B 초과) — visual-kit `index.ts`가 DeltaChip·deltaDisplay 값을 다시 내보내 번들러가 첫 화면 모듈로 봤다. 값 재내보내기를 빼고(타입만) 소비 화면이 `DeltaChip.tsx`를 직접 가져오게 해 해결, 계약 C43에 가져오기 경로 규칙 추가. 비교 마지막 주 입력 거르기 기준은 설계의 "비교 시점"이 아니라 "비교 마지막 주의 끝"(같은 캐시 키 동안 고정 — 캐시 맞음 답 = 새 계산 답)으로 고치고 설계 문서도 정정.
- 2026-11-10T09:30:00Z — [unit u24-value-dashboard] 첫 실측 +4,019B로 몫 초과 → 요청자 결정(B안)으로 설정 섹션·절감 근거 문구를 지연 청크의 `part-messages.ts`로 옮기고 축약. 재시도 버튼 추가로 U18 대시보드 시험의 머리글 선택자를 이름으로 특정(단언 수 유지, 이유 code-summary).
- 2026-11-10T01:30:00Z — (u23-value-server) 계획 대비 편차 4건을 code-summary에 기록: C41 400 코드는 닫힌 오류 열거 때문에 기존 `INVALID_INPUT` 재사용(계약 요약도 함께 갱신), 닫힌 스키마는 Fastify 기본 검사기의 removeAdditional·coerceTypes 때문에 라우트 명시 검사로, 진입 묶음 +306B(새 계약 상수), register.ts 없이 main.ts 직접 조립.
- 2026-11-10T01:30:00Z — (u23-value-server) 검토 Major 1건으로 캐시 키를 `snapshotId | mappingVersion | baseline updatedAt | mode | weekStart(조직)/intentKey(인텐트)`로 확장 — 히어로 캐시 키와 정합. BR217.1 문구와 C40 설명도 함께 수정. 히어로-U23 일치 시험 3개 추가.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-10T01:30:00Z — (u23-value-server) 같은 주 안에서 새 기록 없이 진행 중 실행의 경과 시간만 늘면 U23 지렛대·리드가 히어로보다 조금 늦게 따라간다(키에 시각을 넣으면 캐시 적중이 사라져 NFR1.234와 충돌). 요청자와 정할 일로 code-summary에 기록.
- 2026-11-10T09:30:00Z — [unit u24-value-dashboard] 검토 Major: U23 `savingsOf`가 절감 0 이하일 때 basis를 보내지 않아 BR223.1의 "근거 펼침 유지"가 실제 응답에선 닿지 않는다(화면은 basis가 오면 그린다). 서버를 고칠지 규칙을 고칠지 요청자 판단으로 code-summary에 기록.
- 2026-11-10T01:30:00Z — (u23-value-server) 읽을 수 없는(EACCES 등) 기준선 파일: 실제 모드는 unset, 샘플 모드는 기본값으로 답하게 구현(손상 파일 처리와 정합). 실제 모드도 통일이 필요하면 요청자 확인.
