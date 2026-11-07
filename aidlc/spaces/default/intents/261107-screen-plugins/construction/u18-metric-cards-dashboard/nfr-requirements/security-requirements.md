# 보안 요구사항 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `functional-design/`(BR115~BR118, Q1 A), `inception/requirements-analysis/requirements.md`(NFR2 보안·접속, NFR4 실제 데이터 금지, NFR5 조회 전용, NFR11 경계), `src/web/app-shell/visual/MetricCard.tsx`(글자는 React 글자 자식만 — 지금 규칙), project.md Forbidden.
>
> 이 단위는 화면만 바꾼다: 새 서버 표면 0(라우트·파일 읽기·응답 변경 없음). 보안 요구는 "지난 규칙이 새 화면 코드에도 그대로"를 확인 가능한 형태로 적는다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.181 | 서버 표면 불변: U18은 서버 코드·API 응답·읽는 파일을 바꾸지 않는다. `127.0.0.1` 바인딩, Origin·Host 검사, CSP는 손대지 않는다(새 완화 없음). 글자 크기 단계 축소 CSS는 기존 스타일시트(`src/web/app-shell/visual/visual-kit.css`)에 넣고, `style` 속성 주입이나 `<style>` 동적 삽입을 쓰지 않는다 | 객관 확인: U18 커밋의 변경 파일 목록(`git diff --name-only`)에 `src/server/` 파일이 없음을 코드 요약에 기록. 기존 보안 시험 그대로 통과 |
| NFR2.182 | 기록에서 온 글자(카드 라벨·값·보조, 수 요약 줄 숫자)는 React 글자 자식으로만 그린다. `dangerouslySetInnerHTML` 금지(지금 규칙 그대로). `unit` prop도 글자 자식으로만 그린다 | ESLint 금지 규칙(지금 있음), 웹 시험(마크업 글자가 글자 그대로 보임) |
| NFR4.181 | 샘플 데이터는 바꾸지 않는다. U18은 새 샘플 값을 만들지 않고, 시험 기대값도 지어낸 지금 샘플 값 그대로다(실제 사내 데이터를 저장소에 넣지 않음 — project.md Forbidden) | 저장소 검사 시험 그대로 통과 |
| NFR5.181 | 조회 전용 + 저장 없음: 펼침 상태는 컴포넌트 상태뿐이다(Q1 A, BR116.2). 펼침·접힘 동작이 `localStorage`·`sessionStorage`·쿠키·URL 질의에 아무것도 쓰지 않는다. 같은 대시보드의 온보딩 닫힘 표시(`onboarding.ts`)와 시연 역할(`role.ts`)의 기존 `localStorage` 사용은 정당한 기존 동작이라 범위 밖이다(그래서 전면 금지 린트 규칙은 둘 수 없다). 출처 폴더에 쓰지 않는 지난 규칙도 그대로다 | 웹 시험: (1) 펼친 뒤 다시 마운트하면 접힘, (2) 펼침/접힘 동작 구간에서 `localStorage.setItem`·`sessionStorage.setItem` 호출 수 증가 0(spy — 온보딩의 `getItem`은 무관), (3) `document.cookie`와 `location.search`가 동작 전후 불변 |
| NFR11.181 | 경계: MetricCard·HeroMetricCard와 카드 CSS는 `src/web/app-shell/visual/`에만 둔다. 화면들은 거기서 가져오고, 숫자의 뜻·계산은 각 화면(소유 단위)에 남는다. VisualKit는 라우터를 가져오지 않는다(지금 BR83.2 그대로). HeroMetricCard는 라벨·값·보조를 MetricCard 틀로 그린다(BR118.2 — `atlas-hero__value` 같은 별도 값 그리기를 걷어냄) | ESLint 경계 규칙, 웹 시험(HeroMetricCard가 그린 DOM에 MetricCard 구조(`atlas-metric` 뼈대·test id)가 있음 — 구조 단언) |
| NFR9.181 | 큰 숫자 직접 그림 재발 방지(AC3.1.3, 기능 설계에서 이 단계로 넘김): ESLint `no-restricted-syntax`로 `awsui-value-large` 글자 리터럴을 `src/web/`에서 금지하되 `src/web/app-shell/visual/**`는 예외로 둔다(선택자는 문자열 리터럴과 JSX 속성 값 두 형태 모두: `Literal[value='awsui-value-large']` 류). 규칙은 기존 `src/web` 설정 블록 안에 더해 뒤 블록이 덮어쓰지 않게 한다. U18이 마지막 직접 그림(IntentCostSlot)을 걷어낸 뒤 켠다. **이 규칙이 막는 것은 `awsui-value-large` 재발뿐이다**: 카드 모양 key-label 직접 그림 세 곳(GovernanceSlots·TraceSummaryLine·TrendLine)의 교체는 이 단위의 웹 시험(교체 후 MetricCard 구조 단언)과 코드 요약의 교체 표로 확인하고, `awsui-key-label` 자체는 절 제목·실패 상태 분기에서 정당하게 쓰이므로 금지하지 않는다 | `npm run verify`의 ESLint + 린트 자체 시험(위반 예시 한 건을 ESLint Node API로 린트해 규칙이 실제로 잡음을 단언) + 코드 요약의 교체 표 |

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 3·Minor 8) 반영: NFR9.181 범위를 `awsui-value-large` 재발 방지로 좁히고 선택자·설정 위치·자체 시험을 명시(M2), key-label 교체 확인을 웹 시험 + 교체 표로 옮김(M2), BR118.2 구조 단언을 NFR11.181에 더함(M2), NFR5.181 확인을 동작 구간 spy + cookie·URL 불변으로 바꾸고 ESLint 언급 제거(M3), NFR2.181 확인을 변경 파일 목록 검사로 객관화(m8).
- [assumption] CSS 컨테이너 쿼리는 외부 입력을 받지 않는 선언형 CSS라 새 공격 표면이 아니다. 카드 폭은 레이아웃이 정하고 기록 값이 선택자에 들어가지 않는다.
