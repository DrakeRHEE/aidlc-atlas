# 비즈니스 규칙 — u28-visual-polish

> 입력: `inception/user-stories/stories.md`(US9.1·US9.2·US10.1의 AC), `inception/requirements-analysis/requirements.md`(FR9.1~9.3·FR10.1, NFR3·NFR7·NFR8·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C43 EmptyState·cssVars·가져오기 경로), `inception/refined-mockups/{mockups,design-system-mapping}.md`(8~10절, 3~4절), 이 단위의 `functional-design-questions.md`(Q1 A·Q2 A·Q3 B), 기존 코드(`src/web/app-shell/visual/{colors.ts,semantic-colors.css,EmptyStateKit.tsx}`, `src/web/u5-cost/{share-colors.ts,charts/donut-slices.ts}`, 빈 상태 11곳의 화면 파일).
>
> 번호는 U28 묶음 BR26x다(U22 BR20x … U27 BR25x, U29는 BR27x).

```yaml
rules:
  # --- 의미 고정 색 (FR9.1, Q1 A) ---
  - id: BR261.1
    statement: 결정 종류(A/R/a/D/RV·자동)·페이즈 5종·플러그인 단계의 그래픽 색은 의미마다 공용 변수 하나뿐이고, 모든 화면은 그 변수로만 그린다
    category: constraint
    applies_to: visual-kit colors.ts의 kind.*·phase.*·plugin.stage 행과 그 색을 쓰는 모든 화면 파일
    trigger: 구현·시험
    logic: >
      colors.ts에서 이 세 가족의 의미마다 그래픽 변수(--atlas-g-*)가 정확히 하나;
      src/web 아래 visual-kit 색 정의 파일(colors.ts·semantic-colors.css) 밖의 파일은 이 의미들을
      semanticColor() 또는 var(--atlas-g-kind-*|--atlas-g-phase-*|--atlas-g-plugin-stage)로만 참조한다.
      **시험의 판정 방식(설계 검토)**: (1) 참조 판정 — 화면 파일에서 세 가족의 토큰 이름(colorChartsPaletteCategorical2 등)·
      변수 이름을 찾아, 공용 변수 참조 말고는 0건; (2) 값 판정 — 세 가족의 라이트·다크 hex 값이 화면 파일에 나오면 실패하되,
      뜻이 다른 곳에서 값만 우연히 같은 자리는 "파일:줄·그 자리의 뜻·범위 밖 이유"를 적은 허용 목록으로만 통과시킨다.
      지금 허용 목록은 두 곳 — `u4-decisions-time/graph/GraphParts.tsx`의 사람 레인 색 `#c33d69`(= phase.inception 라이트 값),
      `u2-ingestion/u2.css`의 스위치 배경 `#2ea597`(= phase.construction 라이트 값) — 이고 둘 다 functional-spec.md 5절의
      범위 밖 목록에 올라 Build and Test가 미룬 항목으로 넘긴다. 허용 목록에 새 줄이 들면 시험이 실패한다
    violation: 같은 의미가 화면마다 다른 색이 되어 시연 중 색의 뜻을 다시 설명해야 한다
    source: FR9.1(합격 기준), AC9.1.1, Q1 A, 설계 검토
  - id: BR261.2
    statement: 이 단위는 세 가족의 보이는 색을 바꾸지 않는다 — 이미 통일된 참조를 시험으로 고정한다
    category: policy
    applies_to: 결정 배지·간트·플러그인 배지·추적 상태 등 기존 화면
    trigger: 구현
    logic: colors.ts의 세 가족 행(토큰·값·글리프)과 semantic-colors.css 값은 변경 전후 동일
    violation: 승인된 색이 다듬기 명목으로 바뀐다(FR9.1 "보이는 색 불변이 기본")
    source: FR9.1, design-system-mapping 3절, Q1 A
  - id: BR261.3
    statement: 세 가족이 아닌 의미의 화면 직접 색은 이번 범위 밖으로 목록에 남긴다
    category: policy
    applies_to: 그래프 사람 레인 8색(graph/GraphParts.tsx), 보고 품질 탭 세 계열(QualityTab.tsx), 비용 막대(u5-cost/format.ts), 화면 틀 CSS(상단 바·시연 강조·설정 미리보기 등)
    trigger: 기능 설계·Build and Test
    logic: 이 단위는 고치지 않고, functional-spec.md 5절의 목록을 Build and Test가 미룬 항목(deferred-backlog)에 옮긴다
    violation: 범위가 몰래 넓어지거나, 찾은 사실이 기록 없이 사라진다
    source: Q1 A
  # --- 비용 도넛 팔레트 (FR9.2, Q2 A) ---
  - id: BR262.1
    statement: 에이전트 비용(도넛과 비용 표의 막대)은 모델 쪽과 하나도 겹치지 않고 눈으로도 구분되는 에이전트 전용 색(확정 8색)을 쓴다
    category: policy
    applies_to: u5-cost 에이전트별 도넛 조각, 에이전트 비용 표 막대
    trigger: 비용 화면 표시
    logic: >
      **지금 규칙**: 에이전트 색 = 공용 색 목록의 새 범위 agent의 8색 — 설치된 Cloudscape 차트 토큰(범주 토큰과 이름 붙은
      차트 팔레트 토큰; 뜻이 붙은 상태·문턱 토큰은 뺌) 가운데 NFR3.282의 조건 (a)~(e)를 라이트·다크 모두 지키는 8개를
      NFR3.282에 적힌 순서로 쓴다(시험으로 확인). 조건을 하나라도 어기면 기준을 낮추지 않고 멈춰 요청자에게 묻는다;
      토큰이 다르다는 것만으로는 부족하다 — 범주 21~30번 일부는 모델 색과 같은 색상 계열에서 밝기만 조금 달라 ΔE 3.7~5.8이다(검토 실측);
      **처음 설계(대체됨 — 이력)**: 범주 차트 토큰 21~24·26~50번 가운데 (a) 대비 3:1, (b) 모델 9색 모두와 ΔE ≥ 20,
      (c) 서로 ΔE ≥ 10을 지키는 9개 — 지금 테마로 만들 수 없어 아래 Q1 A로 바뀌었다;
      **결과(NFR 요구 Q1 A — 요청자 결정)**: 지금 테마로는 (b)를 지키는 9개가 없어(ΔE ≥ 20은 1색뿐) **8색 + 기준 ΔE ≥ 10**
      (모델 9색 모두와, 서로끼리 — 라이트·다크 각각)으로 확정;
      **조합(NFR 요구 Q2 A — 요청자 결정, 코드 생성에서 되돌아와 다시 고름)**: Q1 A의 첫 조합(범주 21·26·30·32·34·36·38·40번)은
      40번 라이트 값이 상태 색(colorChartsStatusMedium)과 같아 값 겹침 금지(BR262.3)를 어겼다; 후보를 Cloudscape 이름 붙은 차트
      팔레트 토큰까지 넓히고 조건 (d) 모든 고정 의미 색과 ΔE ≥ 10, (e) 앱의 어떤 변수와도 값이 같지 않음을 더해 다시 골랐다 —
      colorChartsPaletteCategorical36·Yellow900·PaletteCategorical32·Green1200·PaletteCategorical34·Yellow500·Green700·Red800 이 순서
      (정확한 토큰 이름·실측은 NFR3.282);
      변수 --atlas-g-agent-1..8; 모델 색(--atlas-g-model-1..9)은 지금 그대로;
      에이전트 순위 1~8위는 그 순서의 색, 9위 이후와 금액 없는 줄은 중립색(기타); 모델 쪽은 지금처럼 1~9위
    violation: 같은 색이 왼쪽 도넛에서는 모델, 오른쪽에서는 에이전트를 뜻해 오독을 부른다
    source: FR9.2(합격 기준), AC9.2.1, UI 자료 1.5, Q2 A
  - id: BR262.2
    statement: 한 에이전트는 도넛과 막대에서 같은 색이다 — 지금 모델 쪽 규칙(BR105.1)을 에이전트 쪽에도 같은 모양으로 둔다
    category: constraint
    applies_to: share-colors.ts(막대)·donut-slices.ts(도넛)
    trigger: 비용 화면 표시
    logic: 막대와 도넛은 같은 "어느 쪽(모델/에이전트)" 인자를 받는 한 색 규칙을 쓴다 — 이름 붙은 개수는 그 쪽 팔레트의 색 수(모델 9·에이전트 8)이고 기타 규칙(그 뒤 순위·금액 없는 줄은 중립색 한 조각)은 두 쪽 같음
    violation: 같은 에이전트가 도넛과 막대에서 다른 색이다
    source: 기존 U14 BR105.1, Q2 A
  - id: BR262.3
    statement: 새 에이전트 범위도 공용 색 목록의 규칙을 그대로 따른다 — 한 토큰은 한 범위에만, 값은 설치된 Cloudscape 테마와 같고, 대비는 그래픽 3:1(라이트·다크)
    category: constraint
    applies_to: colors.ts 새 범위 agent, semantic-colors.css
    trigger: 시험
    logic: >
      기존 색 목록 시험(BR80.1·80.3·80.4)이 agent 범위까지 같은 기준으로 확인한다 — 새 행은 ALL_THEME_VALUES(semantic-colors.css 일치
      시험의 원천)에 들어가고, ColorRange에 'agent'가 더해지며, "다른 범위와 값이 겹치지 않음" 시험(지금 plugin 범위만 봄)을
      agent 범위까지 넓히고, BR262.1의 ΔE 조건 시험을 더한다; 기존 이름(ColorRange 'model-agent', MODEL_AGENT_COLORS,
      modelAgentColor — C25 공개 함수)은 바꾸지 않는다(이제 모델만 뜻하지만 이름 변경은 C25 API·기존 시험을 건드리므로 하지 않고
      주석으로 뜻을 적는다); 글자 병기(범례·표의 이름)는 그대로라 색만으로 구분하지 않는다
    violation: 토큰 밖 값이나 대비 미달 색이 들어온다(FR9.3)
    source: FR9.3, AC9.1.2, NFR3
  # --- 빈 상태 (FR10.1, Q3 B) ---
  - id: BR263.1
    statement: 목업 9절의 필수 세 자리는 U22 빈 상태 부품(제목 + 한 줄 설명)으로 그리고, 미확인 클론 0은 ✓ 톤이다
    category: policy
    applies_to: 사람 화면 "미확인 클론" 표, "묶을 만한 사람" 표, 조직 탐색 첫 화면(탐색 화면·상세 패널 두 자리)
    trigger: 그 표·화면이 비었을 때
    logic: >
      미확인 클론: positive=true, 제목 "모든 클론이 사람과 연결됐습니다", 설명 "새 클론이 생기면 여기에 나타납니다";
      묶을 만한 사람: positive=false, 제목 "묶을 후보가 없습니다", 설명 "같은 사람으로 보이는 항목이 생기면 제안합니다";
      조직 탐색 첫 화면: positive=false, 제목 "조직을 골라 시작하세요", 설명 "왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다";
      행동 버튼 없음(다음 행동이 바로 옆에 있음 — 표 위 목록·왼쪽 트리)
    violation: 좋은 소식인 비어 있음이 무뚝뚝한 빈 표로 보인다(UI 자료 1.7)
    source: FR10.1, AC10.1.1, AC10.1.2, 목업 9절
  - id: BR263.2
    statement: 자주 보는 표 여덟 곳도 같은 부품으로 그리되, 지금의 빈 문구를 제목으로 그대로 쓰고 한 줄 설명만 더한다
    category: policy
    applies_to: 설정 출처 목록, 인텐트 목록, 사람 목록, 의사결정 피드, 결정 찾기, 추적 목록, 비용 표, 팀 상세 인텐트 목록 (이 순서)
    trigger: 그 표·목록이 비었을 때
    logic: >
      제목 = 기존 빈 문구 키 그대로(뜻·문구 불변, 사람 목록만 지금 "—"이라 새 제목);
      설명 = 새 한 줄(functional-spec.md 3절 표);
      positive=false(여덟 곳 모두 좋은 소식이 아님); 행동 버튼은 그 자리에 이미 있던 행동이 있을 때만 그대로 옮긴다(새 버튼 없음)
    violation: 같은 성격의 빈 상태가 화면마다 다른 모양이다
    source: FR10.1, AC10.1.1(전체 적용 목록은 FD가 화면 훑기로 확정), Q3 B
  - id: BR263.3
    statement: 빈 상태 적용은 진입 묶음 몫 안에서만 한다 — 넘으면 여덟 곳을 정한 순서의 뒤에서부터 빼고 요청자에게 다시 묻는다
    category: constraint
    applies_to: BR263.2의 여덟 곳
    trigger: 코드 생성의 묶음 실측
    logic: >
      진입 묶음 한도 709,610B는 바꾸지 않는다. **어림(설계 검토)**: 문구는 화면이 지연 묶음이어도 각 화면의 messages에 실려 진입에
      들어간다 — 열한 곳 문구 약 30개(ko·en)는 gzip 약 700~900B, EmptyStateKit + CSS 약 250~300B(처음 진입에 듦), 에이전트 8색
      (CSS 변수 18개 + 목록 코드) 약 250~300B → 합 약 1.2~1.5KB로, U28 몫(+600B, U25가 덜 쓴 369B를 더해도 +969B)을 넘는다.
      그래서 **빈 상태는 처음부터 지연 묶음 `empty-states`로 나눈다**(U24 B안 선례 — 부품 지연 + 그 부품 쪽 문구):
      EmptyStateKit과 열한 곳의 새 제목·설명 문구(ko·en)는 그 묶음에, 진입에는 작은 지연 경계만 남고, 묶음이 오기 전에는
      그 자리의 **지금 빈 문구 한 줄을 그대로 보인다**(필수 3자리의 옛 키도 그래서 남긴다 — 대체 문구). 이렇게 하면 진입 증가는
      지연 경계 + 에이전트 8색 정도(어림 약 400~500B)로 몫 +600B 안이다.
      실측이 그래도 몫을 넘으면: (1) U25가 덜 쓴 369B를 U28로 재배분(NFR 단계가 명시), (2) 그래도 넘으면 멈춰 요청자에게
      "여덟 곳을 뒤에서부터 n곳 빼기 / U29 몫(+200B) 재배분" 중 고르게 한다 — 필수 3자리는 빼지 않는다
    violation: 한도를 바꾸거나 요청자 모르게 범위를 줄인다
    source: NFR10, Q3 B(요청자가 몫 재배분·지연 분리 필요성을 알고 고름), 설계 검토
  - id: BR263.4
    statement: 빈 상태 문구는 ko·en 둘 다이고 글자 자식으로만 그린다; 기존 시험이 쓰던 test id는 그대로 남긴다
    category: constraint
    applies_to: 열한 곳의 빈 상태
    trigger: 구현
    logic: >
      새 문구는 지연 묶음 `empty-states`의 문구 표(그 묶음 쪽 — 화면 접두사 그대로, BR263.3)에, 기존 빈 상태의 test id(예:
      people-unresolved-empty)는 부품을 감싸는 자리에 그대로 두어 기존 시험이 같은 요소를 찾는다; 행동 버튼은 부품의 고정 id
      `empty-state-action`을 쓴다(C43 action에는 id 자리가 없고 U22 부품은 바꾸지 않음) — 그래서 인텐트 목록 [필터 지우기]의
      옛 id `u3-intent-clear`를 찾던 시험(`tests/u3-hierarchy-people/web/intent-filters.test.tsx`)은 감싸는 id 안의
      `empty-state-action`을 찾도록 바꾸고 이유를 남긴다; 기존 시험의 기대 문구가 바뀌면 단언 수 유지 + 이유 기록.
      같은 표의 "쪽 범위 밖"(`u3-intent-beyond`, [1쪽으로]) 상태는 데이터가 비어 있음이 아니라 쪽 번호 문제라 이번에 바꾸지 않는다
      (functional-spec.md 5절 목록)
    violation: 기존 시험이 깨지거나 단언이 줄어든다
    source: NFR8, NFR7, team.md Testing Posture
```

## 규칙 요약

| 묶음 | 규칙 | 요지 |
|---|---|---|
| 의미 고정 색 | BR261.1~261.3 | 세 가족은 의미마다 변수 하나·화면은 그 변수로만(참조 판정 + 값 판정·허용 목록 두 곳), 보이는 색 불변, 다른 의미의 직접 색은 범위 밖 목록 |
| 도넛 팔레트 | BR262.1~262.3 | 에이전트 전용 8색(토큰은 NFR3.282 — 대비 3:1·모델 색과 ΔE ≥ 10·서로 ΔE ≥ 10·고정 의미 색과 ΔE ≥ 10·값 겹침 없음, NFR 요구 Q1 A·Q2 A), 9위 이후 기타, 도넛과 막대 같은 규칙, 기존 색 목록 시험을 agent 범위까지 |
| 빈 상태 | BR263.1~263.4 | 필수 3자리(미확인 클론 ✓), 자주 보는 표 8곳(기존 문구 = 제목 + 한 줄 설명), 부품·문구는 지연 묶음 `empty-states`(오기 전엔 지금 문구), 그래도 넘으면 재배분·묻기, ko·en·test id 유지(행동 버튼은 `empty-state-action`) |

## Assumptions & Open Questions

- [닫힘 — NFR 요구 Q1 A] 처음 조건(9색, 모델 색과 ΔE ≥ 20)은 지금 테마로 만들 수 없어(실측 ≥ 20은 21번 1색뿐) 요청자가 **8색 + ΔE ≥ 10**을 골랐다. ΔE 계산 방법은 NFR3.282(sRGB → XYZ D65 → Lab, CIE76, 반올림 없이 ≥).
- [닫힘 — NFR 요구 Q2 A] 첫 조합(범주 21·26·30·32·34·36·38·40번)은 코드 생성 실측에서 40번 라이트 `#cc5f21`이 상태 색과 같아 되돌아왔다. 요청자가 조합을 처음부터 다시 고르기를 택했다. 그래서 고정 의미 색과 ΔE ≥ 10, 값 겹침 없음 조건을 더해 8색을 다시 골랐다(NFR3.282). 이 결과 NFR 설계 Q1 A에서 받아들였던 근접 쌍도 없어졌다.
