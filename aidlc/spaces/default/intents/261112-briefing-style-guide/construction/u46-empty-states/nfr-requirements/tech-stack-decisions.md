# 기술 선택과 그 밖의 비기능 요구 — U46 u46-empty-states

> 입력: `construction/u46-empty-states/functional-design/{functional-spec,rules,frontend-components}.md`, `inception/requirements-analysis/requirements.md`(NFR4·NFR5·NFR6·NFR7·NFR9·NFR11·NFR12), `inception/contract-design/contract-summary.md`(C43), 코드 지식 베이스 `technology-stack.md`, `vitest.config.ts`(PATH_TARGETS — `empty-state-places.ts` 소유 u28-visual-polish), U28 부품 `src/web/app-shell/empty-states/*`.

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 빈 상태 부품 | U28 `LazyEmptyState` + U22 `EmptyStateKit` 그대로 | 새 부품 없음, AC12.1.1 |
| 문구 | 지연 청크 `empty-states`의 `empty-state-messages.ts` | 진입 절약(U28 방식) |
| 자리 표 | `empty-state-places.ts`에 자리 id 24개, 긍정 하나 | U28 구조 그대로 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR4.461 | 새 설명은 모두 ko·en 쌍이다. 접두사는 U28과 같은 `u1.shell.empty.`이다. 등록된 문구 묶음과 키가 겹치지 않는다. | U28 문구 시험(기대값 변경, 단언 수 유지) + 새 쌍 시험 |
| NFR5.461 | API·숫자·문구의 뜻은 바뀌지 않는다. 제목은 지금 문구 키 그대로다. 기존 test id는 그대로 남는다. 새 test id는 자리 표대로다. 기존 시험의 기대값이 바뀌면 이유를 적고 단언 수를 유지한다. 대상은 functional-spec.md 5절 목록이다. | 코드 요약의 전/후 표 |
| NFR6.461 | 청크가 오지 않거나 실패하면 그 자리만 오늘의 한 줄 문구다. 모르는 자리 id나 빠진 문구도 그렇다(U28 규칙). 다른 자리와 화면은 그대로다. | 화면 시험(청크 실패 가짜) |
| NFR9.461 | 줄 커버리지 80%, 경로 목표 95% 그대로다. `empty-state-places.ts`(소유 u28-visual-polish)는 이 단위가 고치지만 소유 목록은 바꾸지 않는다. 새 자리의 기대값은 U28 시험 파일에 더한다(단언 수는 늘 뿐 줄지 않음). 자리 표·문구 시험은 U28 시험 파일(`tests/u28-visual-polish/server/{empty-state-places,empty-state-messages}.test.ts`)에만 둔다. 그래서 U28 한정 실행만으로 95%를 넘긴다. 이 단위의 새 순수 파일은 없어 PATH_TARGETS는 57 그대로다. | `npx vitest run --coverage tests/u28-visual-polish`에서 `empty-state-places.ts` ≥ 95%, verify |
| NFR9.462 | 시험의 양과 종류는 Standard다. 자리 표·문구는 단위 시험, 코드 위치 28곳은 화면 시험이고 화면 단위별로 묶는다. e2e는 바뀐 화면 가운데 빈 상태를 데모에서 볼 수 있는 곳의 axe를 본다. | 시험 수 기록 |
| NFR11.461 | 경계: 화면 단위는 지금처럼 app-shell의 `LazyEmptyState`만 가져온다. 새 ESLint 경계는 없다. 지연 청크 안의 화면 코드도 같은 진입 부품을 가져오고, 청크끼리 정적으로 가져오지 않는다. | 린트, check-bundle(정적 도달 없음) |
| NFR12.461 | 이 단위는 측정(진입 전/후, 청크 바이트)과 기대값 이동표를 코드 요약에 남긴다. 목록 밖 약 35곳의 목록은 인텐트 끝 deferred-backlog로 넘긴다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR10(비용 통제): 바깥 호출이 없다.
- 서버 쪽 NFR1(서버 시간): 서버를 바꾸지 않는다.
