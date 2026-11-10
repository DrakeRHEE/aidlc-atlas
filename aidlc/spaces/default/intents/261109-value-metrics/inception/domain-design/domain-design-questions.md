# 도메인 설계 질문 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md`(Q1~Q8 답 반영), codekb `architecture.md`·`component-inventory.md`(2026-11-09, 커밋 4311326), `inception/practices-discovery/team-practices.md`.
>
> 기존 경계 규칙(NFR11, ESLint)이 이미 정하는 것은 묻지 않는다: 기록 파일 파싱(FR11의 test-results.md 포함)은 `record-reader`에만, 시간 계산은 `shared/time-rules`에만, "도입 전" 판정은 U9 `trace-state.ts`의 확장, 델타 칩·빈 상태 공용 부품은 visual-kit(C25), 색 변수는 visual-kit의 기존 `--atlas-g-*` 체계 승격. 아래 3개만 자리가 갈리는 결정이다.
>
> 핵심 제약: 서버 단위는 **앞 번호 단위만** 가져올 수 있다(ESLint). 보증 카드의 ④ 요구 사슬 연결률은 U9 소유이므로, U8(보고)은 U9를 가져올 수 없다 — 네 값을 한 곳에서 묶으려면 U9 뒤 번호가 필요하다.

## Questions

## Q1. [아키텍트] 가치 파생 지표 서버 계산의 자리 (FR1~FR4, NFR11)

지렛대·절감 추정·리드 문장 조각·거버넌스 보증 4값을 서버 어디에서 계산할까요?

A. **새 서버 단위 하나**(U22류) — U3~U9의 문을 모아 네 지표를 한 곳에서 집계(U8 `value-metrics/` 패턴 재사용: 순수 계산 + snapshotId 슬롯). 보증 ④(U9) 포함 전부 가능. 가치 지표가 한 폴더에 모여 경계가 또렷함.
B. U8 확장 — 지렛대·절감·리드는 U8 `value-metrics/`에, 보증 카드만 U9에 새 집계. 새 단위가 없지만 "보증"이 추적 단위에 얹혀 응집이 깨짐.
C. 각 소유 단위에 분산 — 지렛대는 U8, 절감은 U5, 보증 ②③은 U4, ④는 U9. API가 네 곳으로 흩어져 화면이 네 번 부름.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me — "추천대로 할께 하지만 앞으로는 추천하는 이유에 대해 자세히 적어줘." → 추천 이유 상세 기록 규칙을 project.md에 남김)

## Q2. [아키텍트] 화면 부품과 대시보드 배치의 소유 (FR3·FR4·FR7, 재구성 금지 제약)

리드 문장·거버넌스 보증 카드·절감 카드 화면 부품을 누가 소유하고, 대시보드 2단 재배치는 누가 할까요?

A. **새 단위의 화면 폴더가 세 부품을 소유**하고 대시보드 숫자 자리(C26) 또는 기존 자리 체계로 끼움 + **2단 재배치·최대 폭은 web-u3 Dashboard가 수행**(U18 재배치 선례 그대로). 부품과 배치의 책임이 갈려 경계가 깨끗함.
B. 전부 web-u3에 — 부품도 배치도 대시보드 소유. 새 화면 단위는 없지만 보증 데이터(새 단위 API)와 화면이 다른 단위에 놓임.
C. 부품을 visual-kit에 — 공용 부품화. 그러나 visual-kit은 데이터를 모르는 경계(messages·shell-context만 가져옴)라 데이터 카드에는 부적합(델타 칩·빈 상태만 visual-kit).
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Q3. [아키텍트] 조직 기준선의 저장 구역 (FR2.4, NFR5)

기준선 두 값(+통화)을 앱 데이터 폴더 어디에 저장할까요? (app-settings는 구역 파일마다 소유 단위가 있다 — settings·sources: U2, catalog·catalog-demo: U6.)

A. **새 구역 `baseline`·`baseline-demo`** — U6 카탈로그의 실제/샘플 분리 패턴 그대로, 소유는 새 단위. 기존 settings 구역 모양 불변(NFR7 정신).
B. 기존 `settings` 구역에 필드 추가 — 파일이 하나 덜 생기지만 소유가 U2에 남아 새 단위가 U2 구역을 고치는 모양이 됨.
X. Other (please specify)

[Answer]: A (2026-11-09, Guide me)

## Assumptions & Open Questions

- [assumption] 배치 작업(대시보드 2단, 보고 델타 칩 교체, 추적 줄, 피드 접기, 그래프 라벨, 도넛 팔레트, 빈 상태, 설정 기준선 입력 칸)은 각 화면의 기존 소유 단위(web-u3·u8·u9·u4·u5·u2) 안의 수정이다 — 새 구성 요소가 아니라 기존 구성 요소의 변경으로 목록에 담는다.
- [assumption] FR11(test-results.md 파싱)은 Could이며, 구현 시 파서는 record-reader(C18의 build-and-test-summary.md 선례), 소비는 파생 지표 계산부다.
