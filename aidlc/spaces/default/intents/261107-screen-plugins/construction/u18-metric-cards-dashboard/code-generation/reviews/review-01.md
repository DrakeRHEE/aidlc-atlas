**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 요약

U18 변경(카드 한 규격, 대시보드 재배치, 카드 교체, 시험 이동)은 BR115~BR118의 구조를 대체로 충실히 따른다. 정적 근거로 확인한 항목은 다음과 같다.

- 서버 코드(`src/server`) 변경이 없다.
- 접힘 상태는 `DetailedNumbers.tsx`의 `useState(false)` 하나에만 있다. URL, storage, cookie에 쓰지 않는다.
- 문턱값 185/158px와 `min-inline-size: 133px`는 `visual-kit.css`에 실측 도출 근거와 함께 들어 있다.
- `eslint.config.js`에 `no-restricted-syntax` 규칙이 있고 visual 블록에서만 `off`로 예외를 둔다.
- 이동한 시험 파일은 `expect(` 수를 줄이지 않았다.

다만 BR115.2의 "보이는 요소 기준 첫 화면 유일성"을 실제로 단언하는 시험이 없다는 Major 1건과 Minor 몇 건이 있다. 이 리뷰는 정적 읽기와 읽기 전용 명령으로만 했고, `npm run verify`는 지시대로 다시 돌리지 않았다. 통과 여부는 code-summary의 기록(exit 0, 272파일 1,557개, 끝-끝 100개)을 그대로 인용한 것이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |

### 초점별 판단

1. **BR 적합성**
   - BR115.1 순서는 `Dashboard.tsx`에서 제목 → 온보딩 → hero → `SummaryLine` → (`ColumnLayout` 2열: 최근 결정, 조직 표) → `DetailedNumbers`이다. `dashboard.test.tsx` 순서 시험도 같다.
   - BR116: `DetailedNumbers.tsx`가 6개 count 카드와 채워진 슬롯 카드를 모두 담고, 링크·test id·`SLOT_OWNERS`가 그대로이며 항상 접힌 채 시작한다.
   - BR117: `SummaryLine.tsx`는 같은 `DashboardCounts`로 6개 항목과 `조직 탐색 →` 링크를 그린다. 추가 요청은 없다.
   - BR118.1: 문턱값 185/158과 133px 바닥이 CSS에 있다. 근거는 실측(184.06/157.77/131.47px)에 올림 +1px을 더한 W(28)=186, W(24)=159, W(20)=133이고, 설계의 도출식과 일치한다. 경계 폭 탐침은 `page.evaluate`로 `visible:true`와 `font`를 단언한다.
   - BR118.3: 교체는 카드 그리기만 건드린다. `GovernanceSlots`의 U16 글자와 `TraceSummaryLine`의 U20 글자는 건드리지 않았다.
2. **보안·NFR**
   - `src/server` 변경 0건.
   - 접힘 상태는 storage·cookie·URL에 쓰지 않는다.
   - 값은 React 텍스트 자식으로만 그린다. `unit`도 텍스트 자식이다.
   - ESLint 규칙과 visual 블록 예외가 있고, 실제 설정을 읽는 `lint-rule.test.ts`가 있다.
   - `ResizeObserver`는 0건이다. resize 리스너는 `RelativeTime.tsx` 한 파일로 pin되어 있고 주석으로 문서화되어 있다.
3. **시험 무결성**: 표의 12개 파일 중 8개를 `git show HEAD:<file>`와 현재 파일의 `expect(` 수로 대조했다. 전→후는 아래와 같고 모두 code-summary 표와 일치하며, 줄어든 파일은 없다.
   - polish.spec 42→42
   - reports.spec 59→59
   - governance.spec 52→52
   - demo.spec 34→34
   - charts.spec 45→47
   - slots.test 31→31
   - dashboard.test 17→19
   - dashboard-layout.test 17→17

   `measureCards`는 `width===0 || height===0`인 카드를 건너뛰고 폰트 로드를 기다린다. 하지만 측정 전에 "보임 + 폭>0"을 단언하지는 않는다. 화면별로 `toBeVisible()`로 먼저 기다리므로(204~219줄) 실질적으로는 충족된다. 다만 카드가 하나도 안 잡히면 `no card measured` 문제로 잡힌다. axe는 모든 등급을 세어 라이트·다크 × 접힘·펼침을 돌린다. 위 Major가 이 영역의 유일한 구멍이다.
4. **개발자가 지목한 어긋남 4건**
   - (1) 정적 검사 범위를 `RelativeTime.tsx` 한 파일로 pin: **허용**. 새 사용은 실패하고 `ResizeObserver`는 0건을 유지한다.
   - (2) hero의 Cloudscape `Container` 내부 리스너 1개 허용(MetricCard 단독은 0개): **허용**. U18이 도입한 것이 아니며, MetricCard 쪽 0개 단언은 유지된다.
   - (3) 장면 1 강조 이름 `조직 수 카드`가 실물과 어긋남: **허용(후속 확인)**. BR115.4가 "메시지 그대로"를 명시했으니 규칙에 맞다. 다만 사용자에게 보이는 이름이 어긋나므로 U7/U21 쪽에 문구 정정 후속 항목으로 남겨 두길 권한다.
   - (4) NumberSlot·CostSlots를 바꾸지 않음: **허용**. 값 문자열에 단위가 섞여 있어 분리하면 보이는 글자가 바뀌는 것이 BR118.4 위반이라는 판단이 맞다.
5. **기록**
   - `source-manifest.json`의 `writes`는 git이 보고하는 수정·신규 소스·시험 파일을 모두 포함한다. 확인한 근거는 아래와 같다.
     - `src/web` 변경 파일 13개 + 신규 2개
     - 시험 변경 파일들
     - `eslint.config.js`, `vitest.config.ts`
     - U18 신규 시험 6개
   - 누락은 찾지 못했다. 인텐트 상태·audit·memory 변경은 소스가 아니므로 제외가 맞다. 작업 트리의 `.DS_Store`는 U18과 무관한 잡파일이다.
   - `traceability.json`의 target은 실제 존재하는 시험 파일과 code-summary를 가리킨다.

**Verdict:** READY
