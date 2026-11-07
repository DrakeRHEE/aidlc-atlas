# 보안 설계 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `nfr-requirements/security-requirements.md`(NFR2.181~NFR11.181), `functional-design/rules.md`(BR116.2, BR118), `eslint.config.js`(지금 `src/web` 설정 블록, `react/no-danger`), `src/web/u3-hierarchy-people/onboarding.ts`(정당한 localStorage 사용).
>
> 서버 표면 변화가 없으므로 이 설계의 실체는 "화면 코드가 지난 규칙을 벗어나지 않게 막는 장치"다.

## 1. 서버 표면 불변 (NFR2.181)

- U18 커밋은 `src/server/`를 건드리지 않는다. 확인은 객관식: 커밋 전 `git diff --name-only`의 결과에서 `src/server/` 경로가 없음을 코드 요약에 기록한다.
- 단계 축소 CSS·카드 CSS는 전부 `src/web/app-shell/visual/visual-kit.css`(기존 외부 스타일시트)에 둔다. `style` 속성 동적 조립·`<style>` 삽입 금지 — CSP를 건드릴 일 자체가 없다.

## 2. 기록 글자 취급 (NFR2.182)

- 카드 라벨·값·보조·`unit`은 모두 React 글자 자식으로만 그린다. `react/no-danger` ESLint 규칙(기존)이 지킨다.
- 수 요약 줄의 숫자는 `DashboardCounts`의 number 값이고, 문구는 i18n 사전에서 온다 — 기록 원문이 선택자·속성에 들어가지 않는다.

## 3. 저장 없음 설계 (NFR5.181, BR116.2)

- "자세한 숫자"의 펼침 상태는 `DetailedNumbers` 컴포넌트 안의 `useState`(기본 false) 하나다. ExpandableSection은 controlled로 쓴다(`expanded` + `onChange`) — 상태의 위치가 코드에서 한눈에 보이고, "다시 마운트하면 접힘" 시험이 상태 소유를 직접 확인한다.
- 시험 범위(요구대로): 펼침/접힘 동작 구간에서 `localStorage.setItem`·`sessionStorage.setItem` 증가 0, `document.cookie`·`location.search` 불변. 온보딩(`onboarding.ts`)·시연 역할(`role.ts`)의 기존 localStorage 사용은 범위 밖.

## 4. 큰 숫자 직접 그림 재발 방지 — ESLint 규칙 설계 (NFR9.181)

- 위치: `eslint.config.js`의 **기존 `src/web` 설정 블록 안**에 더한다(뒤 블록이 같은 규칙을 통째로 덮는 플랫 설정 특성 때문에 새 블록을 만들지 않는다).
- 규칙(개요, ≤15줄 — 검토 m1: JSX 속성의 문자열 값도 `Literal` 노드라 선택자는 하나로 충분하고, 둘이면 위반 한 건에 보고가 두 번 난다):
  ```js
  // inside the existing src/web block's rules (eslint.config.js line ~854)
  'no-restricted-syntax': [
    'error',
    { selector: "Literal[value='awsui-value-large']",
      message: 'Draw big numbers through VisualKit MetricCard (U18 one-card spec).' },
  ],
  ```
- 예외: `src/web/app-shell/visual/**` 전용 블록이 이미 있다(`eslint.config.js` 866행 부근, `no-restricted-imports`·`no-restricted-globals`만 설정). 새 블록을 만들지 않고 **그 기존 블록에** `'no-restricted-syntax': 'off'`를 더한다 — 플랫 설정 순서(예외 블록이 src/web 블록 뒤)는 이미 만족한다(검토 m2).
- 자체 시험(검토 m3): 임시 설정으로 `Linter`를 돌리면 실제 블록 배치·예외를 확인하지 못하므로, **실제 `eslint.config.js`를 읽는 `ESLint` 클래스**로 두 가지를 단언한다 — `src/web/foo/Bar.tsx` 경로의 위반 예시 문자열은 오류 1건 이상, `src/web/app-shell/visual/Probe.tsx` 경로의 같은 문자열은 이 규칙 오류 0건. "규칙이 있다"가 아니라 "이 설정에서 작동한다"를 확인한다.
- 범위 한정(요구대로): 이 규칙이 막는 것은 `awsui-value-large` 재발뿐이다. key-label 카드 모양 세 곳의 교체는 U18 웹 시험(교체 후 `atlas-metric` 구조 단언)과 코드 요약의 교체 표가 확인한다. `awsui-key-label` 자체는 금지하지 않는다(절 제목·실패 분기의 정당한 사용).

## 5. 경계 (NFR11.181)

- MetricCard·HeroMetricCard·카드 CSS는 `src/web/app-shell/visual/`에만. VisualKit는 라우터를 가져오지 않는다(기존 ESLint 경계 규칙 유지).
- HeroMetricCard는 라벨·값·보조를 MetricCard 틀로 그린다(BR118.2): `atlas-hero__value` 직접 그리기를 걷어내고 MetricCard를 합성한다. 웹 시험이 HeroMetricCard DOM에서 `atlas-metric` 뼈대를 단언한다.

## 6. 샘플 데이터 (NFR4.181)

- 새 샘플 값 없음. 시험 기대값은 기존 샘플 값 그대로(값·뜻 불변, BR118.4). 저장소 검사 시험은 손대지 않고 그대로 통과한다.

## Assumptions & Open Questions

- 검토(Minor m1~m3) 반영: 선택자를 하나로 줄임(JSX 속성 문자열도 `Literal`), visual 예외는 866행의 기존 전용 블록에 추가, 자체 시험은 실제 설정을 읽는 `ESLint` 클래스로 못 박음(위반 경로 1건 이상 + visual 경로 0건).
- [assumption] 이 규칙이 잡는 것은 **정확히 같은 문자열 리터럴만**이다. `className="awsui-value-large x"` 같은 합성 문자열이나 템플릿 리터럴 조립은 잡지 못한다 — 지금 코드베이스에 그런 꼴은 없고(`variant="awsui-value-large"` 단일 꼴), 자체 시험이 규칙 자체의 회귀를 지킨다.
