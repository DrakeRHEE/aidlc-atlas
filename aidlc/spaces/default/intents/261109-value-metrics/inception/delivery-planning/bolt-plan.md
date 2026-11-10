# Bolt 계획 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`, `inception/domain-design/components.md`(구성 요소 경계 — 각 Bolt가 손대는 구성 요소의 근거), `inception/contract-design/contract-summary.md`(C40~C47), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md`, `inception/practices-discovery/team-practices.md`, 이 단계의 `delivery-planning-questions.md`(Q1 A·Q2 A).
>
> **Bolt** = 한 작업 단위를 Construction 단계들(기능 설계 → NFR → 코드 생성 → 검증)로 한 번 통과시키는 전달 조각. 이 프로젝트는 1 Bolt = 1 작업 단위(U15~U21 선례 — `main` 커밋 이력과 1:1). 걷는 뼈대(처음부터 끝까지 도는 최소 조각을 먼저 만드는 방식)는 쓰지 않는다 — 기존에 끝-끝으로 도는 앱의 수정이라 매 Bolt를 `npm run verify`로 확인한다(team.md). 전부 직렬, 담당은 전부 AI 개발자.
>
> 순서 선택(Q1 A): 기반 먼저 + 가치순 — DAG의 위상 제약 안에서 Must 여섯을 앞에 모은다. 근거는 `risk-and-sequencing-rationale.md`.

## Bolt 순서

| # | Bolt (단위) | 우선순위 | 복잡도 | 완료 정의(DoD) 요약 | 확신 가설 — 이걸 끝내면 무엇이 증명되나 |
|---|---|---|---|---|---|
| 1 | U22 u22-value-kit | Must 기반 | M | DeltaChip·빈 상태·형식 함수 2종이 visual-kit에, 단위 시험 + axe, verify 통과, **번들 실측**(Q2 A — 넘으면 이 Bolt 안에서 지연 분리) | 공용 규격이 성립하고 진입 번들 여유 안에 들어간다 |
| 2 | U23 u23-value-server | Must 기반 | L | C40·C41 API가 샘플·실제 모드에서 동작, 수식 FD 확정 반영, 캐시 키 3성분, 과장 방지·분모 0 분기 시험, 기존 `*_REQUIRED_FIELDS` 불변 | 파생 지표가 기존 값의 재조합만으로 계산되고 기존 응답이 안 깨진다 |
| 3 | U24 u24-value-dashboard | Must 가치 중심 | L | 대시보드 2단+리드 문장+보증·절감 카드+기준선 칸+요약 탭 지렛대 줄, 자리 계약(C42) 구현, 1600·1280 빈 띠 기준, axe | **앱이 처음으로 "그래서 좋다는 건가?"에 답한다** — 가치 주장이 첫 화면에 모임 |
| 4 | U25 u25-report-chips | Must | M | 보고 6카드·히어로 칩 교체(C47+어댑터), 겹침 버그 수정 확인, 히어로 지렛대 문구 144px 상한 | 델타 규격 하나가 두 화면에서 통하고 겹침 버그가 사라진다 |
| 5 | U26 u26-trace-before | Must | M | FD가 정한 판정 규칙+R-11 정의 구현, [도입 전] 줄 표시, FR6.4 불변식 시험(기존 분류 전후 동일) | 실제 모드의 도입 전 인텐트가 실패로 읽히지 않는다 |
| 6 | U27 u27-feed-graph | Should | M | 피드 연속 접기(A·R·D 비접힘·필터 전 판정), 그래프 라벨 겹침 0+포커스 그룹, 기존 확인 내용 유지 | 결정 많은 인텐트가 훑어 읽힌다 |
| 7 | U28 u28-visual-polish | Should | M | 색 변수 승격(의미별 변수 하나 시험), 도넛 팔레트 분리, 빈 상태 3곳 ✓ 톤 | 같은 의미=같은 색이 전 화면에서 성립한다 |
| 8 | U29 u29-test-metrics | **Could — 생략 가능** | S | test-results.md 보수적 파싱(C45 함께-있거나-없음), 규모 조각 표시, 실패 시 조용히 생략 | 규모 주장에 시험 수·커버리지가 더해진다 |

## Bolt별 상세

- **각 Bolt의 공통 DoD**(team.md): 그 단위의 시험이 정식 산출물로 포함되고, 커밋 전 `npm run verify` 통과(린트·형식·타입·샘플 감사·시험+커버리지 80%/경로별 95%·끝-끝·번들 검사), `main` 커밋 1개(단위 이름) + 푸시, GitHub Actions 녹색(실패 시 fix-forward 커밋 별도).
- **Bolt 1 (U22)**: 예상 데모 — 스토리북류 화면 없음: 단위 시험과 verify로 확인, 칩·빈 상태는 Bolt 3·4에서 화면에 등장. 번들 실측이 이 Bolt의 추가 체크포인트(Q2 A).
- **Bolt 2 (U23)**: 예상 데모 — `curl 127.0.0.1:4780/api/v1/value/insights`가 샘플 모드에서 네 묶음을 반환. FD(이 단위의 기능 설계)가 지렛대·절감·보증 ②③ 수식을 먼저 못 박는다.
- **Bolt 3 (U24)**: 예상 데모 — 대시보드에서 리드 문장·2단 그리드·절감 카드(미입력 안내 → 설정에서 입력 → 추정 표시)를 한 흐름으로 시연. 가치 자료 1절의 네 문제가 화면에서 사라졌는지가 검증 기준.
- **Bolt 4 (U25)**: 예상 데모 — 1600×1000 보고 요약 탭(지난주)에서 비용 카드 겹침 없음(FR5.4 합격 기준) + 히어로 칩.
- **Bolt 5 (U26)**: 예상 데모 — 실제 모드 추적 목록에서 `starter-kit-polish` 류가 [도입 전] 배지로 보이고, 끊김 있는 완료 인텐트는 이전과 동일.
- **Bolt 6 (U27)**: 예상 데모 — 결정 많은 샘플 인텐트의 피드가 "a 답변 12건" 접힘으로, 그래프 라벨 겹침 0.
- **Bolt 7 (U28)**: 예상 데모 — 비용 화면 두 도넛의 색이 구분되고, 사람 화면 빈 상태가 ✓ 톤.
- **Bolt 8 (U29, Could)**: 시작 전에 생략 판단(AC11.1.3 — 설계·코드 계획이 근거와 함께 제안, 요청자가 게이트에서 확정). 생략 시 `deferred-backlog.md`에 "구조화 파일이 생기면"으로 남기고, 그 사실을 Build and Test 요약이 확인한다. **인텐트 종료 조건(검토 R-10)**: Bedrock 경영 브리핑 제외 항목도 같은 파일에 남긴다.

## Construction 진행 방식

- 반복: **단위-주요**(한 단위의 기능 설계 → NFR 요구 → NFR 설계 → 코드 생성 → 체크포인트를 끝내고 다음 단위), 실행: **직렬**, 체크포인트: **사용** — 기본값 그대로, 변경 없음.
- 검증 명령: 별도 확정(아래 질문) — 매 단위 체크포인트에서 재사용.
- 남은 단위를 자동으로 이어갈지(autonomous)/체크포인트마다 검토할지(gated)는 Construction 시작 때 묻는다(team.md — 뼈대 없음 경로).

## Assumptions & Open Questions

- [assumption] 시연 태그 `v0.4.0`은 모든 Bolt와 Build and Test가 끝나고 CI가 통과한 커밋에만 붙인다(team.md).
- [assumption] FD 확정 항목(수식·판정 규칙·R-11·자리 세부)은 각 Bolt의 기능 설계가 그 Bolt 시작 시점에 닫는다 — 단위-주요 걷기라 선행 입력이 자연스럽게 준비된다.
