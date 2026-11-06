# 기술 선택 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/functional-design/{functional-spec.md, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR3, NFR8, NFR9, NFR10, NFR11), `inception/contract-design/contract-summary.md`(C19, C20, C25, C26, C28), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md`, `construction/u11-intent-detail/nfr-design/logical-components.md`(PATH_TARGETS 소유자 규칙), team.md(Testing Posture, Code Style).

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.22 | 새 실행 의존 0개(`package.json` dependencies 그대로). 서버 계산은 TypeScript + 지난 time-rules(`humanWaitIntervals`, `runSpan`, `weekStartsOf`, `splitByWeeks`), 화면은 U10 `HeroMetricCard`·`Sparkline` + Cloudscape `Alert`·`Button`·`Table`·`ExpandableSection`(이미 설치) | NFR10, 계산 규칙의 출처 하나(C24) |
| NFR8.21 | 시각은 UTC ms로 계산하고 주 경계는 서버 시간대(`CostLedger.timeZone`와 같은 값)로 나눈다. 숫자·날짜 글자는 앱 언어(ko·en)로, 새 문구는 ko·en 모두 둔다 | NFR8, C19 meta.timeZone |
| NFR9.21 | 시험: Vitest server(ValueMetrics 순수 계산·경로·캐시·성능, U4·U5 새 문), web(HeroSlot, 표시 글자, OnboardingCard, 대시보드 배치), Playwright 끝-끝(대시보드 핵심 지표·안내 카드·axe). `vitest.config.ts` include에 `tests/u12-dashboard-hero/{server,web}` | team.md Testing Posture(test-after, Standard) |
| NFR9.22 | 경로별 95% 기준: `src/server/u8-reports-analytics/value-metrics/**`, `src/web/u8-reports-analytics/hero-format.ts`, `src/web/u3-hierarchy-people/onboarding.ts`(안내 카드 판단 순수 함수 `onboardingOf` — 기능 설계 frontend-components.md 6절에 더함, 코드 생성에서 만듦). 소유자 [u12-dashboard-hero]. 전체 80% 그대로 | NFR9(새 계산은 경로 기준 대상), U11 소유자 규칙 |
| NFR3.21 | 접근성: 대시보드(기록 있음 + 안내 카드, 표로 보기 펼침, 기록 없음 안내 카드, 핵심 지표 오류 상태)를 라이트·다크에서 axe 모든 등급 0건. 카드 안 Tab 정지 없음, [표로 보기]·[다시 시도]·안내 버튼은 키보드로 | NFR3, team.md axe 규칙, interaction-spec |
| NFR3.22 | 색만으로 뜻을 주지 않는다: 이번 주 점은 속 빈 점 + "이번 주, 진행 중" 글자, 빈 주는 표에서 "기록 없음" 글자 | NFR3, AC2.1.4·AC2.1.5 |
| NFR11.22 | 코드 위치: 서버 계산은 U8 안 `value-metrics/`(C28, 이후 U13이 같은 모듈에 더함), 경로는 U8 `routes.ts`에 하나 더함, 화면 자리 부품은 U8 화면, 안내 카드는 U3 화면, 시연 버튼은 U7 화면. 공유 응답 타입은 `src/shared/contracts/` | NFR11, C28, ADR-002(숫자 자리) |
