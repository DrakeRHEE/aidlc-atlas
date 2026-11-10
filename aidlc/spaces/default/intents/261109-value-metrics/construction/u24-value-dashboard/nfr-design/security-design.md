# 보안 설계 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/nfr-requirements/security-requirements.md`(NFR2.241·NFR3.241·NFR4.241·NFR7.241·NFR8.241·NFR9.241·NFR10.241·NFR11.241), `construction/u24-value-dashboard/functional-design/{rules,frontend-components}.md`(BR221~228).

## 공격 표면 (NFR2.241)

- 새 서버 코드 없음 — U23의 기존 경로만 호출. 기준선 입력은 숫자 2 + 통화 열거 — 경계 검증은 서버(C41 400), 화면 검증은 UX. 기록에서 온 글자(링크 라벨·조직 이름)는 React 글자 자식으로만.

## 접근성 (NFR3.241)

- axe 등급 무관 0건 라이트·다크: 재배치 대시보드(리드·보증·절감·규모 행), 설정 섹션, 요약 탭 줄. [추정] 배지·상태 안내는 글자 병행. 폼은 가시 라벨 + FormField errorText, 전부 키보드 가능.
- e2e 상태 생성: 절감 4상태 axe는 `page.route` 응답 치환(쓰기 없음), 기준선 저장 폼 e2e는 임시 작업 공간(U26 trace.spec.ts 선례) 또는 명세 끝 원복.

## 품질 게이트 (NFR9.241·NFR10.241·NFR7.241·NFR11.241)

- **PATH_TARGETS**: `lead-template.ts`·`insights-view.ts`(labelKey 대응·unit 형식·조각 생략·절감 4상태 분기의 순수 표시 계산) 2파일을 기존 형식(95%, 소유 `u24-value-dashboard`)으로 등재, 실측 100% 기록. vitest include: server `tests/u24-value-dashboard/web/**/*.test.ts`, web `.../**/*.test.tsx`. 설정 시험 기대값 갱신은 단언 수 유지.
- **묶음(NFR10.241, 요청자 결정 — 구현 실측 +4,019B 초과 후 B안 승인)**: 자주 쓰는 문구(리드·보증·카드 제목 등)만 register.ts 등록으로 진입에 남기고, **설정 섹션·절감 근거 문구(약 1/3)는 지연 청크의 부품 쪽으로 이동**(언어 전환은 부품이 기존 useT 언어 값으로 자체 번들 문구를 고름 — 등록 키 겹침 검사 밖이므로 `u10.value.` 규율은 리뷰로 지킴) + 문구 축약. register.ts·훅·순수 2파일은 진입에 남고, **부품 6개(자리 5 + BaselineSettingsSection)는 처음부터 `React.lazy()` 분리** — 자리 부품은 u9 선례의 등록 수준 lazy, 설정 섹션은 web-u2에서 lazy import(Suspense). vite 그룹 `value-insights`: **test는 부품 6개 `.tsx`만** 고르고 **`priority: -2`**($initial 아래 — 선례 그대로, 진입 잔류분이 걸리지 않게), check-bundle에 **경로 한도 시작값 30,720B**(explorer-panel 선례 수준 — 실측 뒤 U21처럼 조인다)로 등재(설계 검토 R-04). 몫 +2,500B(gzip·진입분) 초과 시 한도 변경 없이 요청자에게 질문(멈춤 조건).
- **오류 경계(설계 검토 R-02)**: lazy 부품 6개를 `suspended()` 감싸개 안에서 **오류 경계로 감싼다**(ExplorerPanelBoundary·SpreadTabBoundary 선례 — getDerivedStateFromError + lazy(load) 재생성 재시도). 실패 표시는 부품별 BR 규칙: 리드는 블록 생략, 카드는 카드 안 오류 문구 + 재시도, 설정 섹션은 섹션 안 문구. 청크 적재 실패를 흉내 내 다른 대시보드 요소가 남는지 확인하는 시험 1개를 더한다 — "부품별 실패 격리" 주장의 근거.
- **기존 시험 이동(NFR7.241)**: 대시보드 배치·온보딩·요약 줄·U18 접힘·설정 기존 항목의 시험을 새 배치 확인으로 이동(단언 수 유지, 이유 기록). "자세한 숫자" 머리글 count 불변. 시연 대시보드·설정 장면 e2e 유지.
- **ESLint(NFR11.241)**: `WEB_RESTRICTED_PATTERNS`에 웹 u10 금지 패턴 + u10 자신·web-u2 예외 블록(u8 선례), u10 수입 허용 목록(visual-kit·contracts·u3 slots) 강제.

## Assumptions & Open Questions

- 없음.
