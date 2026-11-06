# 성능 설계 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-requirements/{performance-requirements.md(NFR1.51~NFR1.55, NFR10.51), security-requirements.md(NFR6.51·6.52), tech-stack-decisions.md(NFR3.51, NFR9.52)}`, `construction/u14-polish-fixes/functional-design/{functional-spec.md, rules.md BR99.1~BR106.1, frontend-components.md 8절}`, `inception/contract-design/contract-summary.md`(C25, C29), 지금 코드 `src/server/u3-hierarchy-people/{routes.ts(/intents, /intents/facets), directory/}`, `src/server/u5-cost/routes.ts`(`splitKeys`, MAX_COST_KEYS), `src/server/record-reader/types.ts`(IntentRecord.stageChecklist), `src/web/app-shell/{ShellLayout.tsx, App.tsx, registry.ts}`, `scripts/check-bundle.mjs`(ENTRY_GZIP_LIMIT 709,610).

## 1. 진행률 경로 (NFR1.51)

```
GET /intents/progress?keys=k1,k2,...      # U3 routes.ts, '/intents/facets'와 같은 정적 경로(:intentKey보다 먼저)
  keys = splitProgressKeys(raw)          # U5 splitKeys와 같은 규칙: 50개, 빈 조각 400, key 길이 상한
  { snapshot } = await cache.directory() # 지난 U3 경로와 같은 입구(데이터 모드 전환 가드도 /intents/facets와 같음)
  records = recordsByIntentKey(snapshot) # progress.ts: 스냅샷 객체당 한 번(WeakMap<Snapshot, Map>), workspaces→spaces→intents 훑기
  for key in keys: rec = records.get(key); if rec: push(stageProgress(rec))
```

- 지금 U3 디렉터리 색인(`DirectoryIndex.intentByKey`)의 값에는 `stageChecklist`가 없고 그것은 `snapshot.workspaces[].spaces[].intents[]`의 `IntentRecord`에만 있다. 그래서 `progress.ts`가 스냅샷마다 한 번 `Map<intentKey, IntentRecord>`를 만들고(WeakMap 키 = 스냅샷 객체 — 바뀐 스냅샷은 저절로 놓임) 이후 요청은 조회만 한다. intentKey 조립은 `directory/build.ts`의 `${spaceKey}/${record.dirName}` 규칙을 한 함수로 내보내 둘이 함께 쓴다.
- `stageProgress(record)`(순수, 95% 대상): `completed = status === 'complete'`, 체크리스트 줄마다 `skipped = mode SKIP(대소문자 무시) 또는 mark S·s`, `done = !skipped && mark x·X`, `total = 줄 수 − skipped`. 목록이 없으면 0·0.
- 규모 시험: 지난 U3 합성 세계(인텐트 2,000개)에 단계 목록을 붙여, 첫 호출(맵 만들기 포함) ≤ 200ms와 이후 key 50개 요청 중앙값 ≤ 50ms를 따로 잰다(CI 두 배).

## 2. 화면 요청 (NFR1.52, NFR6.51)

- 목록: 쪽 응답 뒤 `progressKeys(rows)`(list-model.ts, 순수) = status complete이고 쉼표 없는 key만. 비면 요청하지 않음. 요청마다 key 집합을 기억하고, 응답이 오면 지금 쪽의 key 집합과 같을 때만 반영한다(늦은 응답 버림). dataVersion이 바뀌면 다시 부른다.
- 상세 머리: 완료일 때만 key 하나. 같은 머리 부품이 인텐트 상세와 탐색 안 상세에서 쓰인다.

## 3. 공유 틱과 상대 시간 (NFR1.53)

- 앱 틀 `now.tsx`: `NowProvider`가 `setInterval` 하나(60초)로 `now`를 바꾸고 `useNow()`가 읽는다. 시험은 `NowProvider value={고정}`로 넣는다. 칸마다 타이머 없음. `NowProvider`와 제목 대상 문맥은 `App.tsx`에서 `ShellProvider` 안쪽, `RouteOutlet` 바깥에 둔다(`ShellLayout`은 라우트마다 다시 마운트되므로 거기 두지 않음). 시험: 라우트를 두 번 옮긴 뒤에도 타이머가 하나.
- `RelativeTime`은 `formatRelative(instant, now, lang)`만 부르고 툴팁은 열릴 때만 그린다(닫힌 동안 절대 시각 글자는 숨긴 글자 하나). 툴팁은 `position: fixed`로 칸 바로 아래에 그려([코드 생성 정정] body 포털은 axe `region` 위반이 나서 쓰지 않고 칸 바로 옆에 그린다 — 랜드마크 안에 남음. 열린 채 스크롤·창 크기 바뀜이면 닫고, 오른쪽 끝에서는 창 안으로 옮김) 표 칸·overflow에 잘리지 않고, 칸과 툴팁이 2px 겹치게 붙이며 포인터가 떠난 뒤 100ms 지연으로 닫아 칸 → 툴팁 이동 중 닫히지 않는다. 시험(`relative-time.test.tsx`): 호버 유지(포인터가 툴팁 위), Esc 닫힘 + 포커스 칸에 남음, 포커스 이동 → 닫힘.
- 시험: 가짜 시계로 피드 200줄 + 목록 50줄 그린 뒤 틱 한 번의 다시 그리기 시간 ≤ 50ms(React Profiler 또는 `performance.now()` 구간).

## 4. 문서 제목 (NFR1.52, NFR6.52)

- 앱 틀 `document-title.tsx`: `RouteOutlet`이 고른 라우트(지난 찾기 — 정확한 경로 먼저, 그다음 패턴)에서 `screenName = t(route.titleKey ?? menuKeyFor(route.path))`, 상세 이름은 `useTitleTarget(name)`이 문맥에 넣고 라우트가 바뀌면 지운다. `useLayoutEffect`로 같은 그리기 안에서 `document.title = documentTitle(screenName, target, appName)`(title.ts, 순수).

## 5. 스켈레톤 (NFR1.54)

- 모양마다 고정 높이(card = 숫자 카드 높이, row = 표 줄 높이, chart = 차트 자리 높이)로 응답 뒤 자리 튐 없음. 움직임은 CSS `@keyframes`(밝기), `@media (prefers-reduced-motion: reduce)`면 `animation: none`.

## 6. 진입 묶음 (NFR10.51)

- U14 코드는 진입에 들어간다(앱 틀·목록·공용 부품). Cloudscape `button-dropdown`·`expandable-section`은 이미 진입에 있음.
- 코드 생성 첫 단계에 `npm run build && npm run check:bundle`로 U14 전 진입 바이트를 기록(설계 기준 703,016B), 마지막에 다시 재서 증가분과 남은 여유를 코드 요약에. 증가분이 5,000B를 넘으면 (1) 새 문구를 화면 묶음 쪽 문구 등록으로(U13의 `ChartMessages` 방식), (2) RelativeTime 툴팁·FilterSection을 화면 지연 묶음으로. 한도는 그대로. `check-bundle.mjs`는 전체 한도만 강제하므로 "U14 전 기준 대비 증가 ≤ 5,000B"는 코드 생성 완료 조건(코드 요약의 측정 기록과 리뷰 점검 항목)으로 지킨다.

## 7. 성능 시험

| 시험 | 데이터·조건 | 판정(로컬, `CI=true` 두 배) |
|---|---|---|
| `tests/u14-polish-fixes/server/progress-scale.test.ts` | 지난 U3 합성 세계 인텐트 2,000개 + 인텐트당 단계 30줄(SKIP·S 섞음), 지어낸 값 | 첫 호출(맵 만들기) ≤ 200ms, 이후 key 50개 요청 예열 1 + 5 중앙값 ≤ 50ms |
| `tests/u14-polish-fixes/web/relative-time-tick.test.tsx` | 가짜 시계, 피드 200줄 + 목록 50줄 | 틱 한 번 다시 그리기 ≤ 50ms, 타이머 하나 |
| `tests/e2e/u14-polish-fixes/polish.spec.ts` | 샘플 모드 | 설정 메뉴 열기·필터 펼침 100ms, 쪽 바꿈 → 진행률 1초, 첫 화면 콘솔 오류 0건 |
