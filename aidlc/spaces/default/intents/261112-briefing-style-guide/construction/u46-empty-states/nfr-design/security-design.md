# 보안·접근성 설계 — U46 u46-empty-states

> 입력: `nfr-requirements/security-requirements.md`(NFR2.461~2.464, NFR3.461~3.464), `nfr-requirements/tech-stack-decisions.md`(NFR6.461), `functional-design/{functional-spec,frontend-components}.md`, U22 `EmptyStateKit.tsx`, U28 `empty-states/*`.

## 1. 통제 목록

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | 제목·설명은 React 글자 자식으로만 그린다(U22 부품 그대로). 제목은 화면이 넘기는 지금 문구(`t(키)`)다. 설명은 고정 문구다. | EmptyStateKit, 부르는 곳 | NFR2.461 |
| SC-2 | 새 설명 24쌍은 자리 채움(`{…}`)이 없고 기록 글자를 담지 않는다. 등록 문구 묶음과 키가 겹치지 않는다(U28 시험이 강제). | empty-state-messages.ts | NFR2.461, NFR4.461 |
| SC-3 | 새 색·간격 값이 없다. U37 정적 스타일 시험 0건, 허용 목록 빈 배열이다. | — | NFR2.462 |
| SC-4 | 서버·CSP·바인딩·Host·Origin 검사와 실행 의존은 그대로다. | — | NFR2.463 |
| SC-5 | ✓ 톤은 `orgs.unassigned` 하나다. 장식 ✓(aria-hidden)와 화면 읽기 "좋은 상태"가 함께 있다. | empty-state-places.ts `POSITIVE` | NFR3.462 |
| SC-6 | 빈 상태는 제목 요소를 만들지 않는다. 조직 탐색 "기록 없음"의 h2가 없어져도 페이지 h1(U38)은 하나다. | ExplorerPage | NFR3.463 |
| SC-7 | 링크 둘(설정, 카탈로그로)은 빈 상태 아래에 링크 그대로 둔다(role link, href, 키보드). | AidlcCatalogTab, InternalStatusTable | NFR3.464 |
| SC-8 | 청크 실패·모르는 자리·빠진 문구는 그 자리만 오늘 문구다. 콘솔에는 U28 이름(`u28-empty-state-failed`)과 자리 id, 오류 이름만 남는다(기록 글자 없음). | LazyEmptyState(그대로) | NFR6.461 |

## 2. 접근성 시험 범위 (NFR3.461)

자리 25개 가운데 데모 데이터나 e2e 가짜 응답으로 화면에 띄울 수 있는 자리를 e2e axe로 본다(라이트·다크). 띄울 수 없는 자리는 화면 시험으로만 본다. `LazyEmptyState`로 그리는지, 문구, test id를 본다. 코드 요약에 자리별 표를 남긴다.

| 묶음 | e2e 방법 | 비고 |
|---|---|---|
| 보고 탭(병목·품질·조직·규칙·확산·히트맵) | `page.route`로 그 탭의 빈 응답을 돌려줌 | 선례는 U13 `charts.spec.ts`의 활동 응답 가로채기다. 기간 선택으로 닿는지는 선택기 입력 방식을 코드 생성 첫 단계에서 확인한 뒤에만 쓴다 |
| 비용 도넛·일별 | `page.route`로 요약은 비어 있지 않고 차트 자료(몫·일별 점)만 빈 응답 | 비용이 없는 기간이면 `CostPage`는 `u5-empty-period`만, `CostCharts`는 `u5-charts-no-record`·`u5-charts-zero`만 그려 이 자리들이 나타나지 않는다(검토 Major) |
| 비용 몫 막대 둘 | e2e로 닿지 않을 수 있음 | 막대는 `hasCost`일 때만 그려지고, 그때는 몫 자료도 있다. 코드 생성 첫 단계에서 나타나는 조건을 확인하고, 닿지 않으면 화면 시험만으로 확인한다고 적는다 |
| 인텐트 상세(그래프·간트·타임라인·산출물) | 기록이 거의 없는 데모 인텐트, 또는 e2e 가짜 응답(`page.route`) | 코드 생성 첫 단계에서 고른다 |
| 거버넌스(문서·카탈로그·도입·상태·버전) | 데모 스페이스 중 문서·플러그인이 없는 곳, 또는 `page.route` 가짜 응답 | 자리마다 코드에서 나타나는 조건을 코드 생성 첫 단계에서 확인한 뒤 방법을 정한다 |
| 조직 지정 둘, 프로젝트 상세 둘, 조직 탐색 둘 | 데모의 미분류 없음(✓), 지정 없음은 가짜 응답, 팀 하나 프로젝트 | 같음(나타나는 조건을 먼저 확인) |

e2e로 닿지 않는 자리가 나오면 이유와 함께 화면 시험만으로 확인했다고 코드 요약에 적는다.

## 3. 위협과 대응

| 위협 | 결과 | 대응 |
|---|---|---|
| 설명에 기록 글자가 섞임 | 이름이 고정 문구처럼 퍼짐 | SC-2 |
| 문구가 진입에 들어감 | 진입이 커짐 | 지연 청크(U28 구조), check-bundle |
| 링크가 버튼이 됨 | href·새 탭 열기 손실 | SC-7 |
| 제목 요소가 사라져 제목 순서가 깨짐 | axe heading-order | SC-6, axe |

## 4. 시험 설계

| 시험 | 확인하는 것 | 통제 |
|---|---|---|
| S1 | U28 자리 표 시험: 자리 36개 순서, ✓ 셋, 제목 규칙(새 24개는 fallback) | SC-5 |
| S2 | U28 문구 시험: 필요한 키 수(17 → 41), ko·en 쌍, 빈 값 없음, `{` 없음, 접두사, 등록 문구와 안 겹침 | SC-2 |
| S3 | 화면 시험(화면 단위별): 코드 위치 28곳이 그 test id 안에 `empty-state`(청크 뒤) 또는 `empty-state-fallback`(청크 전)을 그림. 여러 표 자리는 `<표 id>-empty`로 구분 | SC-1 |
| S4 | 늦춘 청크 → fallback 먼저 → kit. 실패 청크 → fallback 남음, 다른 자리 그대로, 콘솔 인자 셋 | SC-8 |
| S5 | 링크 둘: role link, href, 빈 상태 밖 | SC-7 |
| S6 | 조직 탐색 기록 없음: h1 하나, heading-order 위반 없음 | SC-6 |
| S7 | e2e axe(닿는 자리 × 라이트·다크). 자리마다 그 test id 안의 `empty-state`(청크가 온 뒤의 부품)와 `empty-state-title`이 보일 때까지 기다린 뒤 axe를 돌린다. `empty-state-fallback`만 보이는 동안에는 돌리지 않는다(검토 Minor) | NFR3.461 |
| S8 | U37 정적 시험 0건 | SC-3 |
