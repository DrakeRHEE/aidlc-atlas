**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Verdict Dictated:** no

대상은 `construction/u18-metric-cards-dashboard/nfr-requirements/`의 다섯 산출물(질문, 성능, 보안, 기술 선택, traceability.json)이다. 상류 입력(rules.md BR115~BR118, functional-spec.md, frontend-components.md, requirements.md NFR1~NFR11, C37, team.md)과 코드(`MetricCard.tsx`, `HeroMetricCard.tsx`, `visual-kit.css`, `eslint.config.js`, `vitest.config.ts`, `check-bundle.mjs`, `onboarding.ts`)를 직접 대조했다.

전체 평가: 서버 표면 불변, 진입 묶음 한도 유지, 의존 0개, 컨테이너 쿼리 선택, PATH_TARGETS 24→25와 소유 단위 판단(HeroMetricCard 제외)은 근거가 맞고 team.md와 충돌하지 않는다. 다만 이 단계가 넘겨받은 핵심 두 과제(AC3.1.3 측정 방식, "공용 카드 하나만" 강제)와 저장 없음 확인 방법에 확인 불가능하거나 실제 코드와 어긋나는 행이 있다.

### Critical

없음.

### Major

**M1. AC3.1.3 측정 기준이 정해지지 않았고, 단계 축소(24px, 20px)는 끝-끝에서 실제로 실행되지 않을 수 있다** (`tech-stack-decisions.md` NFR9.182와 Assumptions, `performance-requirements.md` NFR1.183, `security-requirements.md` NFR4.181)
- AC3.1.3은 "카드 머리·숫자·보조의 글자 크기와 간격을 재면 모든 카드가 같은 값"을 요구한다. 그런데 BR118.1은 큰 숫자를 카드 폭에 따라 28, 24, 20px로 줄인다. 카드마다 값이 달라지는 것이 정상 동작이므로 "모두 같은 값"을 무엇으로 재는지 정해야 한다. 예를 들어 라벨과 보조의 크기·간격만 같은 값으로 비교하고, 값 줄은 허용 집합 {28, 24, 20} 안에 있는지 확인하는 식이다. NFR 행 어디에도 이 정의가 없다. 구현자마다 다르게 해석한다.
- 단계가 바뀌는 카드 폭 문턱값(`@container` 기준 px)과 20px에서도 넘칠 때의 동작(잘림 금지인지, 보조 줄 이동으로 흡수되는지)이 NFR 행에 없다. 컨테이너 쿼리는 카드 폭만 보고 값 글자 수는 보지 못한다. 그래서 "단어 중간에서 줄바꿈 없음, 잘림 없음"은 `white-space: nowrap`과 폭 문턱값의 조합으로만 보장된다. 이 조합이 어떤 값 길이까지 맞는지는 검증 기준으로 적어야 한다.
- NFR4.181은 샘플 값을 바꾸지 않는다고 한다. 하지만 functional-spec 3절의 긴 값 사례(`$1,234,567.89`)나 20px 단계는 현재 데모 데이터로는 나오지 않을 수 있다. 끝-끝이 실제 샘플 값만 쓰면 24px, 20px 규칙은 한 번도 실행되지 않는다. jsdom은 컨테이너 쿼리를 계산하지 못하므로(NFR 자체의 가정) 단위 시험도 "CSS 규칙 문자열이 있다"는 확인에 그친다.
- 필요한 조치: (1) AC3.1.3의 측정 대상과 비교 방식을 NFR 행으로 정한다. (2) 문턱값과 수용 범위(높이 96~144px, 가로 넘침 없음, 값 줄 `scrollWidth <= clientWidth`)를 수치로 적는다. (3) 지어낸 값만 쓰는 방식(테스트 전용 하네스, 또는 컨테이너 폭을 좁히는 끝-끝 설정)으로 3단계를 모두 실행하는 방법을 정한다.

**M2. "공용 카드 하나만" 강제(NFR9.181)가 주장하는 범위보다 좁고, 구현 방식이 불충분하다** (`security-requirements.md` NFR9.181, `tech-stack-decisions.md` NFR11.182)
- NFR9.181은 "카드 모양 key-label 직접 그림의 재발도 이 규칙이 막는다"고 쓴다. 규칙이 금지하는 것은 `awsui-value-large` 하나뿐이다. `awsui-key-label`은 `CostPage.tsx`와 `GuidePanel.tsx`의 절 제목, 그리고 `NumberSlots.tsx`(64행)·`CostSlots.tsx`(78행)의 실패 상태 분기에서 정당하게 쓰이므로 금지할 수 없다. 따라서 `GovernanceSlots.tsx`, `TraceSummaryLine.tsx`, `TrendLine.tsx` 세 곳이 MetricCard로 바뀌었는지는 이 규칙이 확인하지 않는다. 확인 방법이 `npm run verify`의 ESLint로 적혀 있으나 실제로는 코드 검토이고, 측정 시험이 화면 4곳만 돌므로 나머지는 비게 된다.
- `HeroMetricCard.tsx`는 `awsui-value-large`를 쓰지 않고 `atlas-hero__value`로 값을 그린다. BR118.2("같은 틀로 그린다")를 확인하는 NFR 행이 없고 규칙도 이를 막지 못한다. 규격이 두 갈래로 갈라질 수 있다.
- 구현 상세가 빠졌다. 선택자 형태(예: `JSXAttribute[name.name='variant'][value.value='awsui-value-large']`와 `Literal` 변형 둘 다 필요), `src/web/**`에 적용하고 `src/web/app-shell/visual/**`는 끄는 방식, 규칙이 실제로 위반을 잡는다는 증거가 없다. 현재 설정에서 `no-restricted-syntax`는 `src/web/**`에 한 번도 쓰이지 않았지만, 플랫 설정은 같은 규칙을 뒤 블록이 통째로 바꾼다. 이후 단위가 `src/web` 하위에 이 규칙을 따로 더하면 U18 규칙이 조용히 사라진다. "ESLint가 통과한다"는 규칙이 있다는 증거일 뿐 규칙이 작동한다는 증거가 아니다.
- 필요한 조치: 주장을 "큰 숫자 직접 그림(`awsui-value-large`) 재발 방지"로 좁히고 key-label 교체는 코드 요약의 교체 표로 확인한다고 쓴다. 규칙 선택자를 명시한다. 위반 예시 한 건을 린트하는 자체 시험(또는 `eslint --rule` 스모크)을 더한다. HeroMetricCard가 MetricCard 틀을 쓰는지를 구조 단언 행으로 둔다.

**M3. 저장 없음(NFR5.181)의 확인 방법이 실제 코드와 맞지 않는다** (`security-requirements.md` NFR5.181)
- "ESLint"가 확인 방법으로 적혀 있으나 `eslint.config.js`에는 `localStorage`/`sessionStorage`를 막는 규칙이 없다. 그리고 막을 수도 없다. `src/web/u3-hierarchy-people/onboarding.ts`(대시보드 자체의 온보딩 닫힘 표시)와 `src/web/u7-demo/role.ts`가 `localStorage`를 정당하게 쓴다. 근거 없는 확인 수단이다.
- "storage 호출 없음 — spy" 시험도 범위를 정하지 않으면 실패한다. 대시보드가 온보딩 조건 확인으로 `getItem`을 부를 수 있기 때문이다. 펼침 동작 전후의 `setItem` 호출 수 증가가 0임을 확인하는 식으로 범위를 좁혀야 쓸 수 있다.
- URL 질의에 쓰지 않는다는 항목은 확인 방법 자체가 없다(예: 펼침 뒤 `location.search` 불변 단언).
- 필요한 조치: ESLint 언급을 빼고, 시험 범위를 "펼침/접힘 동작 구간의 `setItem`·쿠키·URL 불변"으로 정한다. 온보딩의 기존 사용은 예외임을 명시한다.

### Minor

**m1. `ResizeObserver`·resize 리스너 spy가 약하다** (`performance-requirements.md` NFR1.183). jsdom에는 `ResizeObserver`가 없어 `vi.stubGlobal`로 자리 표시를 만들어야 하고, Cloudscape 하위 부품이 스스로 등록하는 리스너와 구분해야 한다. `MetricCard`는 `Box`와 `Link`만 쓰므로 쓸 수는 있다. 다만 정적 확인(`visual/` 아래 `ResizeObserver`·`addEventListener('resize'` 문자열 부재를 막는 선택자 또는 grep 시험)이 더 견고하다. 둘을 함께 적기를 권한다.

**m2. NFR6 "해당 없음"은 대체로 타당하나 한 줄 보강이 필요하다** (`traceability.json` NFR6). 서버를 건드리지 않아 깨진 파일 처리는 불변이다. 그러나 NFR6의 "나머지 화면은 그대로"는 이 단위에서 "자리 칸 하나가 실패해도 나머지 카드와 접힌 영역 머리 개수가 정상"으로 번역된다. BR116.1은 이를 암시하고 NumberSlots·CostSlots의 실패 분기는 건드리지 않는다. 실패 상태 분기가 교체 뒤에도 유지된다는 단언을 NFR9.182 시험 목록에 더하거나, N/A 사유에 이 점을 적는다.

**m3. NFR7이 전용 행 없이 다른 행에 섞여 있다** (`traceability.json` NFR7 → "NFR9.182 … BR118.4"). 대응 대상이 NFR 행이 아니라 기능 규칙 ID를 섞어 쓴다. 값·뜻 불변, 기존 응답 모양 시험 통과, 시연 8장면 유지, 시험 이동 시 단언 수 유지는 이 단위의 핵심 호환 요구인데 `NFR7.181` 같은 독립 행이 없다. 시연 장면 중 `scenes.ts`에서 `dashboard-card-*` 선택자를 쓰는 것은 장면 1뿐임을 확인했고(BR115.4와 일치), 이 확인 결과와 "단언 수를 전후 비교하는 방법"을 행으로 정하기를 권한다.

**m4. 진입 묶음 여유 1,518B를 U18 한 단위가 얼마나 쓸 수 있는지 정하지 않았다** (`performance-requirements.md` NFR10.181). 이후 단위(U16, U17, U19~U21)도 ko·en 문구와 CSS로 같은 진입 묶음을 늘린다. U18의 순증가 상한(예: 순증가 +N B 이내)을 정하면 후속 단위의 여유를 지킬 수 있다. i18n 메시지 사전과 진입 CSS도 gzip 대상에 들어간다는 점을 위험 항목으로 적는다. 가정 "교체가 묶음을 줄인다"는 근거가 없으므로 실측 판정을 정본으로 두는 현재 표현은 적절하다.

**m5. NFR1.181의 확인 방법이 모호하다** (`performance-requirements.md`). "네트워크 단언이 있는 기존 시험에서 호출 수가 그대로"는 어느 시험인지 정하지 않았다. 또한 준비 신호를 `dashboard-card-orgs`에서 `dashboard-summary-line`으로 옮기면(functional-spec 4절) "첫 표시 3초"의 의미가 바뀐다. 한도와 CI 여유 배수(2배)를 유지한 채 기준 신호만 옮긴다는 문장과 시험 이름을 적는다.

**m6. 접근성 확인 범위** (`tech-stack-decisions.md` NFR3.181). 라이트·다크 × 접힘·펼침은 대시보드만 해당한다. 카드가 바뀌는 다른 화면(인텐트 요약의 비용, 거버넌스, 추적 요약, 보고 추이)은 기존 axe 시험이 계속 통과해야 한다고 명시한다. 기능 명세 3절의 "200% 확대" 사례는 NFR3.181에 없으므로 확대 상태 가로 넘침 없음 확인(WCAG 1.4.10 재배치)을 넣거나 범위 밖이라고 적는다.

**m7. 컨테이너 쿼리 적용 위험** (`tech-stack-decisions.md` NFR10.182). `container-type: inline-size`는 크기 포함을 켜므로 폭이 내용에 따라 정해지는 곳(인라인 배치, `TrendLine`·`TraceSummaryLine`의 줄 안 배치)에서는 카드 폭이 0으로 줄 수 있다. 격자 칸 안에 있을 때만 안전하다. 카드 배치 규칙(최소 폭)과 미지원 브라우저에서 28px로 남는 점잖은 저하도 한 줄로 적는다. 브라우저 목록(Chrome 105+, Safari 16+, Firefox 110+)은 컨테이너 쿼리 지원 시점과 일치한다.

**m8. 문서 정합** (`traceability.json`, `tech-stack-decisions.md`). team.md에는 경로별 기준이 "지금 22곳"으로 적혀 있으나 실제 `PATH_TARGETS`는 24곳이다(U15). NFR9.183의 "24 → 25"가 코드와 맞다. 이는 U18 범위 밖이므로 Build and Test에서 팀 규칙 문구를 맞추면 된다. `NFR2.181`의 "서버 파일 없음" 확인은 코드 검토뿐이므로, `git diff --name-only`에 `src/server`가 없는지 보는 검사로 바꾸는 편이 객관적이다.

### 상류 정합 확인 결과

| 항목 | 결과 |
|---|---|
| 인셉션 NFR1~NFR11 전부 traceability.json에 있음 | 11/11. NFR6만 N/A(위 m2: 타당하나 보강 필요), NFR7은 전용 행 없음(m3) |
| C37 (`unit` prop, 28→24→20px, 96~144px) | NFR1.183, NFR9.182에 반영. 측정 방식 미정은 M1 |
| BR115~BR118 모순 | 모순 없음. BR118.2 확인 행은 없음(M2) |
| team.md 줄 80%·경로별 95%·소유 단위 규칙 | NFR9.183과 일치. 낮추거나 우회하지 않음 |
| team.md axe 등급 무관 0건, 라이트·다크 | NFR3.181과 일치 |
| team.md 시간 제한 시험 불안정 방지 | 펼침에 시간 시험을 새로 두지 않아 일치 |
| 진입 묶음 한도 | 709,610B 불변(`check-bundle.mjs`와 일치). `ExpandableSection`은 정적 import로 이미 진입 묶음에 있음(10개 파일 확인) |
| `react/no-danger` | `eslint.config.js`에 있음(NFR2.182의 "지금 있음" 사실) |

### 판정

Major 3건(M1, M2, M3)이 있어 준비되지 않음이다. 모두 문서 수정으로 풀린다. 새 설계 결정이 필요한 것은 M1의 문턱값과 3단계 실행 방식뿐이다. 이 지점을 정한 뒤 다시 보면 통과로 갈 수 있다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
