# 전달 계획 질문 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U30~U46 DAG)·`unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`(C48~C63, 열린 질문 12건), `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`(Must 1~8, Should 9~11, Could 12~13, 작업 순서 제약, 빼는 순서), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md`, `inception/practices-discovery/team-practices.md`.
>
> **Bolt**는 작업 단위 하나를 Construction 단계들(기능 설계 → 비기능 요구·설계 → 코드 생성)로 한 번 통과시켜, 돌아가는 결과로 끝나는 전달 조각이다. 팀 방식이 이미 정한 것은 묻지 않는다. Bolt 하나는 단위 하나다(직전 인텐트 선례, 단위마다 커밋 하나 — team.md Way of Working). 실행은 하나씩이다(`main` 직접 커밋, 단위마다 `npm run verify`). 걷는 뼈대(처음부터 끝까지 한 번 도는 가장 얇은 조각을 먼저 만드는 방식)는 쓰지 않는다(classic). 바깥 팀 의존은 없다. 실제 Bedrock 호출 확인은 Build and Test의 수동 1회다(팀 관행 Q3 B). 아래 2개만 요청자의 가치 판단이 필요하다.
>
> DAG가 강제하는 순서: U32는 U30 뒤, U31·U33은 U32 뒤, U34는 U33·U31 뒤, U35는 U33 뒤, U36은 U34·U35·U38 뒤, U38은 U37 뒤, U39~U41은 U38 뒤, U42는 U38·U36 뒤, U43은 U32·U33·U38 뒤, U44·U45는 U36 뒤, U46은 U37 뒤. 요청서의 순서 제약(토큰·색을 화면보다, 특이점을 Bedrock보다 먼저)은 DAG가 이미 지킨다.

## Questions

## Q1. [딜리버리 리드] Bolt 순서 — DAG가 허용하는 길 중 어느 길로 갈까요?

> 근거: 요구사항은 일정이 부족하면 Could(FR12·FR13)와 조직 브리핑(FR3.10, "가장 먼저 뺀다")부터, 그다음 Should 10·11을 뺀다고 정했다. 가장 새롭고 불확실한 것은 브리핑 흐름이다(처음 쓰는 바깥 모델, 새 실행 의존, 개인정보 규칙). 가장 많은 기존 시험 기대값을 바꾸는 것은 스타일 흐름이다.

A. (추천) 기반 먼저, 브리핑 흐름, 그다음 스타일 흐름, Should, Could(빼는 순서의 거꾸로). U30 헬퍼 → U32 특이점 → U31 견고성 → U33 얇은 실 → U34 개인정보 → U35 실제 클라이언트 → U37 토큰·색 → U38 공통 부품 → U36 동의·상한·카드 규격 → U39 셸·대시보드 → U40 인텐트 상세 → U41 보고·비용 → U42 목록·설정 → U43 팀 상황·용어(Should) → U46 빈 상태 → U45 내보내기·차이 → U44 조직 브리핑(Could). — 추천 이유: 가장 불확실한 브리핑 흐름(의존 선택, 개인정보, 가짜 → 실제)을 일찍 끝내 뒤 단위가 그 위에 섭니다. Must가 모두 앞에 모이고, 일정이 밀리면 맨 뒤의 Could부터, 그다음 Should가 빠집니다. 요구사항의 빼는 순서와 정확히 반대 순서입니다.
B. 스타일 먼저. U37 → U38 → U39~U41 → 브리핑 흐름(U30 → U32 → … → U36) → U42 → U43 → Could. — 화면이 일찍 바뀌어 보이지만, 가장 불확실한 브리핑 흐름이 뒤로 밀려 문제가 늦게 드러납니다. 스타일을 바꾼 화면 위에 브리핑 자리를 다시 맞춰야 할 수 있습니다.
C. 위험 먼저. U30 → U32 → U33 → U35(실제 클라이언트와 의존 선택을 가장 일찍) → U34 → U31 → 이후 A와 같다. — 의존 선택과 실제 구현을 가장 먼저 확인하지만, 오래됨(U31)이 늦어 U34의 오래됨 표시가 그만큼 늦습니다. 실제 호출 확인은 어느 쪽이든 Build and Test입니다.
X. Other (please specify)

[Answer]: A

## Q2. [딜리버리 리드] 가장 큰 위험 — 진입 묶음 여유가 CI 기준 778B입니다. 어떻게 대비할까요?

> 근거: 진입 묶음 한도는 709,610B이고, 지금 CI(Node 22·24) 숫자는 708,832B라 여유가 778B다(팀 관행 Q8 A — 로컬 Node 26 숫자에 약 600B를 더해 판단하고, 여유가 1,000B보다 작으면 커밋 전에 Node 22나 24로 한 번 더 잰다). 직전 인텐트는 로컬로는 한도 안이었는데 CI에서 넘쳐 고치는 커밋(`92eb913`)을 따로 냈다. 이번에는 토큰 CSS 변수(U37), 공용 부품 규격(U38), 새 자리 경계 다섯(U32·U43·U44)이 진입 쪽에 닿는다. 새 부품 묶음은 지연 청크로 설계했다(design-system-mapping 3절).

A. (추천) 새 화면 부품은 처음부터 지연 청크로 만들고 진입 쪽에는 경계만 둔다. 단위마다 커밋 전에 Node 22로 `check:bundle`을 재고, 넘으면 그 단위 안에서 지연 분리로 줄인다. 한도를 바꾸거나 예산 방식을 바꾸지 않는다(범위 밖 — 팀 관행 Q10 A). — 추천 이유: 여유가 이미 1,000B보다 작아 팀 관행상 매 단위 Node 22 측정이 필요합니다. 새 부품을 지연으로 두면 진입에 닿는 것은 토큰과 경계뿐이라 넘칠 가능성이 줄어듭니다. 넘쳐도 그 단위 안에서 고쳐 CI 실패 커밋이 생기지 않습니다.
B. 단위마다 진입 몫을 미리 나눈다(예: U37 400B, U38 200B, U32 100B …). 몫을 넘는 단위는 그 자리에서 줄인다. — 넘는 단위가 분명해지지만, 토큰처럼 크기를 미리 알기 어려운 변경에 몫을 정하기 어렵습니다.
C. 진입 줄이기를 먼저 한다(U37 앞에 기존 진입 코드를 지연으로 옮기는 정리). — 여유가 넉넉해지지만, 라우트 지연 로딩·예산 방식 변경은 이번 범위 밖(코드 리뷰 3장)이라 새 범위가 됩니다.
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] Construction은 지금 상태 그대로다: 단위 하나씩(unit-major), 하나씩 실행(serial), 단위마다 확인 체크포인트(enabled). 남은 단위를 자동으로 이어갈지(autonomous), 체크포인트마다 검토할지(gated)는 Construction에 들어갈 때 묻는다(team.md Walking Skeleton).
- [assumption] 확인 명령은 직전 인텐트와 같은 `npm run verify`를 제안한다(린트·형식, 타입, 샘플 감사 기록 검사, 시험+커버리지, e2e, 묶음 크기). 승인은 따로 묻는다.
- [assumption] 담당은 모두 AI(aidlc-developer-agent)다. 1인 개발이고 팀 구성 단계가 없다(classic).
- [assumption] 실제 Bedrock 호출 확인 1회는 Build and Test에서 한다(팀 관행 Q3 B). 그 전 단위들은 가짜 클라이언트로만 시험한다.
