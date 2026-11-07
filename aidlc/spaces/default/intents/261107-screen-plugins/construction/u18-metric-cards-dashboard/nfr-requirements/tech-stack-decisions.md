# 기술 선택 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `functional-design/`, `inception/requirements-analysis/requirements.md`(NFR3·NFR8·NFR9·NFR10), `inception/contract-design/contract-summary.md`(C37), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `vitest.config.ts`(PATH_TARGETS 24곳), team.md(Testing Posture, Code Style, axe 규칙).

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.182 | 새 실행 의존 0개. 접힌 영역은 이미 설치·사용 중인 Cloudscape `ExpandableSection`(10개 화면 파일이 이미 씀 — 묶음 크기 영향 없음)을 쓴다. 글자 크기 단계 축소는 브라우저 내장 CSS 컨테이너 쿼리(`container-type: inline-size` + `@container`)로만 한다 — 라이브러리·폴리필·측정 훅 없음. 끝-끝이 도는 chromium과 지원 대상 최신 브라우저(Chrome 105+, Safari 16+, Firefox 110+)가 모두 지원한다. 적용 조건 두 가지: (1) `container-type: inline-size`는 크기 포함을 켜므로 카드는 폭이 밖에서 정해지는 자리(격자 칸·고정 폭 슬롯)에서만 컨테이너가 된다 — 줄 안(인라인) 배치에 둘 때는 카드에 최소 폭을 준다(폭 0 붕괴 방지). (2) 미지원 브라우저에서는 `@container` 블록만 무시되어 기본 28px로 남는다(점잖은 저하 — 잘림 금지 규칙은 보조 줄 이동이 지킴) | NFR10, BR118.1 |
| NFR11.182 | 코드 위치: `unit` prop과 단계 축소 CSS는 `src/web/app-shell/visual/{MetricCard.tsx, visual-kit.css}`에, HeroMetricCard 틀 맞춤은 `HeroMetricCard.tsx`에 둔다. SummaryLine·DetailedNumbers는 새 부품으로 `src/web/u3-hierarchy-people/`(대시보드 화면 폴더)에 둔다 — 공용 부품이 아니라 대시보드 전용 블록이다. 카드 교체는 frontend-components.md 목록의 각 파일 안에서 한다(새 파일 없음) | NFR11, components.md |
| NFR9.182 | 시험: Vitest web — MetricCard(unit prop, 세 줄 구조, 측정 훅 없음 spy + 정적 검사), HeroMetricCard가 MetricCard 틀을 씀(구조 단언, BR118.2), 대시보드 배치 순서, 수 요약 줄 값, 접힌 영역(늘 접힘·펼친 값·링크·개수 머리), 교체된 카드 4곳 값 유지 + 실패 상태 분기 유지(NumberSlots·CostSlots의 실패 분기 — 자리 칸 하나가 실패해도 나머지 카드와 머리 개수가 정상, NFR6 번역), storage·cookie·URL 미사용(동작 구간). 끝-끝 — 합격선(1600×1000 스크롤 없음, 900×900 2×2 가로 넘침 없음 — 200% 확대 재배치(WCAG 1.4.10)는 이 좁은 화면 검사로 덮는다), 펼침 키보드 조작(Enter·Space·`aria-expanded`), 시연 장면 1(BR115.4), AC3.1.3 측정(NFR1.184 정의), axe 라이트·다크 × 접힘·펼침 0건. 시험 폴더는 `tests/u18-metric-cards-dashboard/web/`과 `tests/e2e/u18-metric-cards-dashboard/`이고 `vitest.config.ts` 프로젝트 목록에 더한다 | team.md Testing Posture, NFR7 |
| NFR7.181 | 호환(전용 행): 숫자의 값·뜻은 바꾸지 않고 서버 응답 모양도 그대로다(기존 응답 모양 시험 통과). 시연 8장면이 모두 동작한다 — `scenes.ts`에서 `dashboard-card-*` 선택자를 쓰는 장면은 1뿐임을 확인했고 BR115.4가 그 선택자를 첫 화면 요소로 옮긴다. 기존 시험 이동은 기능 명세 4절 표를 따르고, 단언 수는 파일별 전후 비교로 유지한다 — 코드 요약의 교체 표에 파일·이동 방법·전후 단언 수를 적는다 | NFR7, team.md(기대값 변경 규칙) |
| NFR9.183 | 경로별 95% 기준: `src/web/app-shell/visual/MetricCard.tsx`를 `PATH_TARGETS`에 더하고 소유자는 [u18-metric-cards-dashboard]로 한다(U18 시험만으로 파일 전체를 덮음 — 한 규격의 강제 지점). PATH_TARGETS 24 → 25곳. 전체 80%는 그대로. HeroMetricCard는 일곱 상태 시험을 U8·U12가 나눠 가져 소유 단위 조건(자기 시험만으로 전체 경로)을 못 채우므로 더하지 않는다(team.md 소유 단위 규칙) | NFR9, team.md |
| NFR3.181 | 접근성: 대시보드는 axe 등급 무관 0건, 라이트·다크 × 접힘·펼침 네 조합 모두. 카드가 바뀌는 다른 화면(인텐트 요약·비용·보고·거버넌스·추적 요약)은 기존 axe 시험(라이트·다크 0건)이 그대로 통과한다. "자세한 숫자" 머리는 버튼이고 `aria-expanded`를 가진다(ExpandableSection 내장). 수 요약 줄의 `조직 탐색 →` 링크와 접힌 영역 안 카드 링크는 키보드로 모두 도달·동작한다. 색만으로 뜻을 전하지 않는다(숫자·라벨은 글자). 200% 확대 재배치(WCAG 1.4.10)는 900×900 가로 넘침 없음 검사가 덮는다(NFR9.182) | NFR3, team.md axe 규칙 |
| NFR8.181 | 새 문구는 ko·en 둘 다: 수 요약 줄(`u3.dashboard.summary.*` — 조직·프로젝트·팀·인텐트·진행 중·미분류·조직 탐색), 접힌 영역 머리(`u3.dashboard.detailed.*` — "자세한 숫자") . 기존 카드 라벨·각주 문구는 키 재사용(값 불변) | NFR8 |

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 3·Minor 8) 반영: NFR7 전용 행 추가(NFR7.181 — 단언 수 전후 비교 방법 포함), 다른 화면 axe 범위와 200% 확대(NFR3.181), 컨테이너 쿼리 적용 조건과 점잖은 저하(NFR10.182), 실패 상태 분기 유지·HeroMetricCard 구조 단언을 시험 목록에 추가(NFR9.182). team.md의 "경로별 95% 지금 22곳" 문구는 실제 24곳과 어긋나지만 U18 범위 밖이라 Build and Test에서 맞춘다(검토 m8).
- [assumption] jsdom은 CSS 컨테이너 쿼리를 계산하지 않으므로 글자 크기 단계는 단위 시험으로 픽셀을 재지 않고, CSS 규칙 존재와 클래스 구조를 확인한다. 실제 맞춤(세 단계 모두, 잘림 없음, 96~144px)은 끝-끝 측정 시험이 확인한다(NFR1.184의 측정 정의와 스타일 주입 방식).
