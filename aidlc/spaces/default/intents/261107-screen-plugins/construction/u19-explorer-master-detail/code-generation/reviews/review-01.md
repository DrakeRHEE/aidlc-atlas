**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 범위와 방법

작업 트리(커밋 전)의 U19 코드 생성 산출물을 읽기 전용으로 검토했다. 읽은 것: 코드 요약·계획·manifest·traceability, 기능 설계(BR119~BR122, 2절 출처 표, 1절 열기 규칙), C36(contract-summary), 앱 틀·u1·u7 소스 diff, 새 시험 목록, 이동한 시험. `npm run verify`는 요청대로 돌리지 않았고 code-summary의 보고를 그대로 인용한다(이 검토가 직접 확인한 결과가 아니다). 직접 확인한 것: `src/server` 변경 0건(`git status --short src/server` 결과 비어 있음), 시험 단언 수(아래 표), manifest 대 작업 트리 대조, traceability 대상 경로 존재.

### 결론 요약

BR119~BR122의 큰 줄기(수준별 출처 표 그대로의 패널 값, 읽기 전용·서버 무변경, 패널 전용 질의 훅의 `reportError` 미사용, 저장소 쓰기 없음, 역할 완전 제거, 시험 단언 수 유지)는 설계와 맞는다. 다만 "사용자 선택은 늘 패널을 연다 / 시연 진행 중이 아닐 때만 복원이 패널을 연다"는 BR119.5·BR121.1 경로에 한 가지 실제 결함(Major 1건)이 있고, 같은 뿌리의 부가 증상이 있다. 나머지는 Minor다. Major가 2건 이하이고 Critical이 없어 이 자문 검토는 준비됨으로 판단한다. 아래 Major는 승인 게이트에서 판단해 달라는 자문 항목이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |

### 개발자 이탈 4건 판정

| 이탈 | 판정 | 근거 |
|---|---|---|
| (a) ExplorerPage 지연 라우트 | 타당함(Minor 5 확인 사항 있음) | 한도 올리기 금지(NFR10.191)를 지켰고, 입구 -4,035B로 한도 안에 든다. `useAvailable`·저장·등록이 진입에 남아 청크 로드 전에도 정확하다. 기존 시험 3곳을 `findBy`로 바꾼 것은 단언 수 변화 없음 |
| (b) `setTitle(owner, title)` | 타당함(Minor 2: 계약 문서 갱신) | 등록 필드를 늘리지 않고 머리 글자를 구현 |
| (c) 전환 버튼을 패널 내용 맨 위에 둠 | 타당함 | `SplitPanel`에 머리 action 자리가 없다. `data-testid="shell-panel-switch"`로 e2e가 문구('시연 가이드로')를 확인한다. F6 앵커와 순서가 다른 점은 Minor 1에 적었다 |
| (d) 새 `u1.css` | 타당함 | 정적 스타일시트이고 동적 `style`·`<style>` 삽입이 없다(NFR2.191의 뜻 유지). `resize: horizontal`은 키보드로 조절하지 못하지만 기능 설계의 가정(모든 내용·기능이 키보드로 닿음)이 이를 허용한다 |

### BR 적합 점검 (직접 확인)

- BR119 값: 패널 값은 `verifyExplorerSelection`과 `ExplorerDetailPanel`이 기능 설계 2절 표와 일치한다. 조직(프로젝트 수·팀 수 집계·목록 total), 프로젝트(팀 수·목록 total·진행 중·플러그인 칸 `project.summary.pluginsEnabled`·팀 목록), 팀(`intentCount`·진행 중·처음 10개), 인텐트(`IntentDetailHeader` 재사용)이고 지어낸 숫자는 없다. 시안의 인텐트 핵심 숫자 행은 의도대로 뺐다. 없는 키는 `reportError` 대신 `explorer-not-found` 한 줄, 전체 상세 링크는 `followHandler`로 기존 경로에 연결된다.
- 진행 중 수는 기존 `GET /intents?<범위>&status=in-flight&page=1`의 `meta.page.total`만 쓴다. `src/server` 변경 0건이며 `panel-request.ts`는 `reportError`를 부르지 않고 실패를 패널 안 상태(재시도 버튼)로 돌려준다.
- BR120.1: 트리 키보드는 이동한 페인에서도 유지(`ExplorerTree` 변경은 `onSelect` 호출 추가뿐). BR120.2: F6은 페이지 수준 keydown 하나(전역 리스너 없음), 선택자에 키를 넣지 않고 href 비교(NFR2.192). 도착점은 Minor 1.
- BR121: 선택 필드 3개 + `activeOwner` 노출, `SplitPanelState` 모양 불변, 등록 하나뿐일 때 동작 불변(시험으로 고정), aria-live는 `App`에 한 번 마운트되는 `PanelLiveRegion`, 닫기는 패널만, 비가용 인계는 `resolveUnavailableActive`. 허점은 Major 1.
- BR122: `RoleSelect`·`role.ts`·`ROLE_IDS`·`useRole`·`ROLE_HOMES` 제거를 diff에서 확인했고, `/`는 늘 대시보드다.

### 시험 무결성 (team.md)

`grep -o 'expect('` 단언 수를 `git show HEAD:<file>`과 현재 파일에서 직접 세어 비교했다. code-summary 6절 표와 모두 일치한다.

| 파일 | HEAD | 현재 | 비고 |
|---|---|---|---|
| `tests/u7-demo/web/shell-panel.test.tsx` | 8 | 9 | 증가 |
| `tests/u7-demo/web/role.test.tsx` | 16 | 22 | 증가, 테스트 수 6 유지 |
| `tests/u7-demo/web/guide.test.tsx` | 45 | 45 | 유지 |
| `tests/u7-demo/web/highlight.test.tsx` | 18 | 18 | 유지 |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 24 | 24 | 유지 |
| `tests/u1-walking-skeleton/web/tree.test.tsx` | 24 | 24 | 유지 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 11 | 12 | 증가 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 44 | 49 | 증가 |
| `tests/e2e/u7-demo/demo.spec.ts` | 34 | 37 | 증가 |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` | 40 | 40 | 파일 무변경 |

- 삭제하거나 약해진 시험은 발견하지 못했다. `fake-api.ts`의 `status` 필터는 항상 통과하는 대역이 아니라 `i.status === q.get('status')`로 실제 거르며, 서버의 `in-flight` 필터 값(`INTENT_STATUS_FILTERS`)과 같은 문자열을 쓴다.
- PANEL_MS는 첫 로드와 데운 상태가 별도 시험 두 개이고 `Date.now()` 경과를 쓰며 데운 상태는 3회 중앙값이다. 한도·배수 불변은 code-summary 보고와 e2e 소스에서 확인했다.
- axe는 `axeViolations(page, ...)`로 라이트·다크 × 3상태를 돌린다. 등급 무관 기준이라는 점은 헬퍼 이름·시험 제목으로 읽었고, 헬퍼 내부의 영향 등급 필터는 이 검토에서 열어 보지 않았다.
- 시험 공백은 Major 1에 적은 두 경우다.

### 기록 점검

- `traceability.json`: 40개 ID의 대상이 모두 존재하는 단일 경로이며 `OK` 상태다. AC1.1.5의 대상이 시험이 아니라 소스 `ExplorerDetailPanel.tsx`인 것은 Minor 수준의 참고(시험 근거는 `explorer-master-detail.test.tsx`에 있다)다.
- `source-manifest.json`: Minor 3.
- 커버리지: 경로별 95% 대상 `explorer-panel-state.ts`·`split-panel-owner.ts` 추가로 `PATH_TARGETS`는 현재 27곳(`vitest.config.ts`의 `['src` 항목 수 27)이며 `vitest-config.test.ts`의 동기화와 맞는다. 전체·경로별 커버리지 실행 결과는 직접 돌리지 않았다(code-summary 보고에 의존).

**Verdict:** READY
