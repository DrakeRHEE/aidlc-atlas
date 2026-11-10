# 논리 구성 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/nfr-requirements/*`(NFR*.24x), `construction/u24-value-dashboard/functional-design/{functional-spec,rules,frontend-components}.md`(BR221~228·부품 계층), `inception/contract-design/contract-summary.md`(C42), `construction/u24-value-dashboard/nfr-requirements/tech-stack-decisions.md`(새 의존 없음).
>
> 구획의 원칙은 **순수 표시 계산 2파일 분리 + 부품 lazy 분리**(NFR9.241·NFR10.241).

| 구획 | 성격 | 책임 | 비고 |
|---|---|---|---|
| `src/web/u10-value-insights/register.ts` (신설) | 등록 | C42 자리 4개 등록(lead·right-column 10/20·extra-line·scale-row) — 부품은 전부 `React.lazy()` 참조, messages ko·en(`u10.value.`만) | 진입에 남는 것: 등록·메시지·훅 |
| `src/web/u10-value-insights/use-value-insights.ts` (신설) | 훅 | 모듈 캐시(방문 수명·PUT/출처 전환 무효화·실패 비보관 — 성능 설계), 오류 경로 분배(404→생략, 리드→블록 생략, 그 외→부품 안 문구) | NFR1.242 시험 3개 |
| `src/web/u10-value-insights/lead-template.ts` (신설) | 순수 | **리드 문장 전담(BR221.1~221.2)** — 조각 available·과장 방지(p=decision-trace.pct)·전 조각 공백 판정과 ko·en 문장 조립(설계 검토 R-06으로 소유 확정) | PATH_TARGETS 95%·소유 u24, 실측 100% |
| `src/web/u10-value-insights/insights-view.ts` (신설) | 순수 | **카드·줄 표시 계산 전담(BR223.1~223.2·BR226.1~226.2)** — 절감 4상태 분기·basis labelKey 대응·unit별 형식 선택·지렛대 줄/규모 행의 조각별 생략 판정(설계 검토 R-06) | PATH_TARGETS 95%·소유 u24, 실측 100% |
| `LeadSentence·GovernanceAssuranceCard·SavingsCard·LeverageLine·ScaleRow·BaselineSettingsSection` (신설 6부품) | 화면 | BR221~226 렌더 — 전부 lazy 분리(`value-insights` 그룹), **오류 경계로 감쌈**(설계 검토 R-02 — ExplorerPanelBoundary 선례, 재시도 포함; 실패 표시는 부품별 BR 규칙) + 자리별 Suspense fallback(설계 검토 R-03 — 카드는 같은 높이 스켈레톤, 블록·줄은 한 줄/null) | u22 DeltaChip·형식 함수 소비 |
| `app-shell/registry.ts` (확장) | 스키마 | card-list 목록 등록 타입 최소 추가(block 중복 등록은 수집 오류·order 동률은 수집 순서) | C42 소유 규칙 |
| `app-shell/ShellLayout.tsx` (확장) | 레이아웃 | 선택 최대 폭 속성(대시보드만 1440) | 다른 화면 불변 |
| `u3-hierarchy-people/{Dashboard,DetailedNumbers,slots}.tsx` (확장) | 자리 주인 | BR225.1 재배치·OrgTable 이동만·규모 행 자리·SLOT_OWNERS 4개 추가·ListSlot 도우미 | U18 재구성 금지 |
| `u4-decisions-time/SummaryTab.tsx` (확장) | 자리 주인 | 경과 줄 아래 extra-line NumberSlot | 기존 줄 불변 |
| `u2-ingestion/SettingsPage.tsx` (확장) | 직접 배치 | BaselineSettingsSection lazy import(Suspense) | ESLint 예외 블록 |
| `eslint.config.js`·`vitest.config.ts`·`vite.config.*`·`scripts/check-bundle.mjs` (확장) | 품질 | 웹 u10 경계 규칙, include·PATH_TARGETS 2파일, `value-insights` 그룹·경로 한도 | NFR9~11 |
| `tests/u24-value-dashboard/web/` (신설) | 시험 | 순수 2파일 `.test.ts`(server 프로젝트 — 조립·형식·생략·4상태 전수), 부품·훅 `.test.tsx`(web — 폼 검증·저장 실패 보존·카드 상태·캐시 4시험(dataVersion 포함)·요청 1회·**오류 경계 1시험**(청크 적재 실패 흉내 — 다른 요소 생존)). **시험 데이터·샘플 값은 전부 지어낸 값, 샘플 기준선은 U23 기본값 재사용**(NFR4.241 — 설계 검토 R-07) | U27 include 선례 |
| `tests/e2e/u24-value-dashboard/` (신설 1명세) | 시험 | 재배치 순서·최대 폭 1440·빈 띠 기준(1600×1000)·절감 4상태 axe(route 치환)·기준선 저장 왕복(임시 작업 공간)·요약 탭 줄 — `watchProblems`·`ensureNavigationOpen`·chromium 채널 | 시연 장면 유지 확인 포함 |
| 기존 시험 (갱신) | 시험 | 대시보드 배치·온보딩·요약 줄·U18 접힘·설정 화면 시험의 기대값 이동(단언 수 유지) — 전수 목록은 코드 계획이 확정 | BR228.1 |

## 실패 영역·격리

- 실패 반경은 u10 부품 각각의 블록·카드 안 — 부품별 독립 로드·오류 격리(NFR6.241)로 대시보드·설정의 기존 기능은 u10 실패와 무관하게 동작한다.
- lazy 분리 덕에 u10 부품 코드 오류는 진입 묶음 로드에 영향 없음.

## Assumptions & Open Questions

- [assumption] registry 목록 등록 타입·ListSlot의 정확한 시그니처와 vite 그룹 등재 형식은 코드 계획이 기존 코드 모양에 맞춰 확정한다 — 구획·책임 배분은 이 문서가 고정한다.
