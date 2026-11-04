# 신뢰성 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/reliability-requirements.md`(NFR6.33~NFR6.37, NFR7.9~NFR7.11, NFR8.4, NFR9.10, NFR10.6, NFR11.5, NFR11.6), `construction/u4-decisions-time/functional-design/rules.md`, `logical-components.md`, U3 `nfr-design/reliability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR6.33 순수·결정적 시간 규칙 | `time-rules`의 함수는 인자만 읽고 `Date.now()`·`new Date()` 없이 now를 받는다(ESLint `no-restricted-syntax` 선택자 `CallExpression[callee.object.name='Date'][callee.property.name='now']`와 `NewExpression[callee.name='Date'][arguments.length=0]`을 그 폴더 블록에 둔다). 구간은 `Math.max(0, end − start)`. 레인 합계는 반올림 전 밀리초를 더하고 보일 때만 반올림. 속성 시험: 무작위 실행·이벤트 500조(시드 고정)로 (a) 구간 ≥ 0 (b) 사람 work + wait ≤ 그 사람이 낀 실행 경과 합 (c) 같은 입력 두 번 같은 출력 |
| NFR6.34 깨진 항목 | 이벤트 만들기 함수마다 `try` 없이도 안전하게: 빠진 필드는 `undefined` → 비움, Options·Dispositions 해석은 실패하면 원문 하나·D 없음(BR26.4, BR26.9). 한 항목의 예외가 인텐트 전체를 막지 않도록 `buildTimeline`이 항목 단위로 감싸고, 실패한 항목 수를 `meta.unplacedEvents`에 더한다 |
| NFR6.35 캐시 열쇠 | U3 C11에 메서드 하나를 더한다(`src/server/u3-hierarchy-people/directory.ts`, C11 더하는 변경): `peopleView(): Promise<{ snapshotId, mappingVersion, resolve(projectKey, cloneId): CloneResolution }>`. 이 메서드는 U3 `cache.people()`이 한 번에 집은 같은 상태(스냅샷 + 거울 + 사람 연결 결과)에서 열쇠와 **동기** `resolve`를 함께 돌려준다. U4 처리기 순서: (1) `await peopleView()` (2) 돌려받은 snapshotId와 그 순간 U2 스냅샷의 snapshotId가 같은지 확인(다르면 1로 한 번 다시) (3) 열쇠 = (snapshotId, mappingVersion)으로 색인 조회 (4) 없으면 그 `resolve`로 동기 `buildTimeline`을 돌려 같은 열쇠로 넣는다. (3)~(4) 사이에 await가 없다. 그래서 열쇠와 결과가 늘 같은 U3 상태에서 나온다. U3 시험: `peopleView`의 열쇠·결과 일치 2개 더함(기존 U3 시험은 그대로). U4 시험: 매핑표 저장을 `peopleView` 직후에 끼워 넣어도 옛 열쇠 아래 새 이름이 들어가지 않음 |
| NFR6.36 옛 기록·U2 시험 | record-reader 변경은 목록·필드를 더하기만 하고 기존 반환 모양을 바꾸지 않는다(`stageChecklist`에 필드 추가, `codeChanges`는 새 선택 필드). U2 시험 전체를 그대로 돌린다. UNIT_* 없는 고정 입력으로 BR27.2 대체 규칙 시험 |
| NFR6.37 고정 시험 입력 | `tests/u4-decisions-time/fixtures/real-shape/`에 실제 형식을 줄인 지어낸 감사 기록 조각(기능 명세 6절의 다섯 경우 + AC2.12.1·AC3.1.1 입력)을 시험 코드가 만든다. 실제 기록 내용은 옮기지 않는다 |
| NFR8.4 시간대 | 계산은 ISO UTC 문자열 → 밀리초. 표시는 `Intl.DateTimeFormat(undefined, …)`. 찾기 기간은 U3와 같은 `localDate(iso, timeZone)` 함수 재사용 |
| NFR10.6 빈 상태 | 화면마다 빈 상태 문구(문구 묶음 `u4.*`)와 Cloudscape `Box`. 오류는 `Alert` |
| NFR11.5 시간 규칙 한 곳 | `src/shared/time-rules/index.ts`만 import 허용(ESLint `no-restricted-imports` 패턴). 서버 숫자와 화면 그래프가 같은 함수를 쓴다는 시험: 같은 입력으로 `/decisions/totals?intentKey=` 값과 화면 요약 값이 같음 |
| NFR11.6 해석 한 곳 | BR34는 record-reader 파일 안. U1 경계 린트 그대로 |
| NFR9.10 커버리지 | 전체 80% 그대로. `vitest.config.ts` 커버리지 `thresholds`에 경로별 `'src/shared/time-rules/**': { lines: 95 }`를 더한다(Vitest 5 글롭 키, 전체 기준은 바꾸지 않음). 같은 파일의 `server` include에 `tests/u4-decisions-time/server/**/*.test.ts`(memory 폴더 제외), `web` include에 `tests/u4-decisions-time/web/**/*.test.tsx`, `memory` include에 `tests/u4-decisions-time/server/memory/**/*.test.ts`를 더한다 |
| NFR7.9 그래프 접근성 | SVG에 `role="img"` + `aria-labelledby`(그래프 제목), 점마다 `<g role="button" tabIndex={0} aria-label="Kim Minji(매핑표), 승인, intent-capture, 09:45, 경과 2.1h 대기 0.9h">`(Tab 순서 = 시각순, Enter·Space로 상세). 레인 이름은 SVG `<text>`. 모양·글자로 종류 구분. 표로 보기는 같은 행(BR29.6). 끝-끝 시험: 라이트·다크 axe 0, Tab으로 점 이동·Enter 상세 |
| NFR7.10 패널 키보드 | 피드 줄은 Cloudscape `ExpandableSection`(Enter). 산출물 패널은 `SplitPanel`(Esc로 닫기), 닫으면 [열기] 버튼으로 포커스 되돌림(ref 보관). 마크다운 제목은 패널 제목(h2) 아래로 한 단계씩 내려 그린다(h1 → h3) |
| NFR7.11 en 문구 | `u4.*` ko·en 키 집합 같음 시험 |

## 린트 구현 메모

- ESLint flat config는 같은 파일에 걸리는 블록의 같은 규칙을 병합하지 않고 뒤 블록이 덮어쓴다. 그래서 `src/web/**` 블록(마크다운 import 제한, time-rules 입구 제한)과 `src/server/u4-decisions-time/**` 블록(RegExp 금지, time-rules 입구 제한)에는 그 파일에 이미 걸린 `no-restricted-imports` 패턴과 `no-restricted-syntax` 선택자(U3 블록의 RegExp 금지·프로세스 모듈 동적 로드 금지 포함)를 **모두 다시 적는다**. 린트 시험: 금지 import·`new RegExp`·`Date.now`를 넣은 작은 파일이 오류가 나는지 `eslint --stdin`으로 확인.

## 단계 실행 만들기 순서 (BR27.2 구현 메모)

```mermaid
flowchart TD
  A[같은 파일 항목을 시각순으로 훑기] --> B{Stage 필드?}
  B -- 예 --> C[현재 단계·단위 갱신<br/>Unit 또는 Plan Target]
  B -- 아니오 --> D[현재 단계·단위를 붙임]
  C --> E{UNIT_STARTED / UNIT_COMPLETED?}
  D --> F[이벤트 후보]
  E -- 예 --> G[단위 실행 열기/닫기<br/>늦게 찍혔으면 앞 실행 끝으로 시작]
  E -- 아니오 --> F
  G --> F
  F --> H[모든 파일 합치기: 시각 → 파일 → 순번]
```

<!-- Text fallback: 같은 파일의 항목을 시각순으로 훑으며 Stage 필드가 있으면 현재 단계와 단위(Unit 또는 Plan Target)를 갱신하고, 없으면 현재 단계와 단위를 붙인다. UNIT_STARTED와 UNIT_COMPLETED는 단위 실행을 열고 닫으며, 단위 사건이 늦게 찍혔으면 시작을 같은 단위의 앞 실행 끝으로 둔다. 모든 파일의 결과를 시각, 파일, 순번 순서로 합친다. -->

## Assumptions & Open Questions

None.
