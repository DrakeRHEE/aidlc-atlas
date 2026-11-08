# 성능 설계 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.211~NFR1.215·NFR1.218·NFR10.211), `scalability-requirements.md`(NFR1.216~217), `functional-design/`(BR131~BR133), 지금 코드 `src/server/u8-reports-analytics/index.ts`·`tests/u8-reports-analytics/fixtures/u8-setup.ts`·`vite.config.ts`·`scripts/check-bundle.mjs`.

## 1. 확산 계산과 문 확장 (NFR1.211~1.213, NFR1.216)

- **순수 함수**: `src/server/u8-reports-analytics/plugin-spread.ts`(새, `calc/**` 밖)에 `spreadRows(summary, orgNameOf)` 하나. 입력은 `AidlcAdoptionSummary`(C34)와 조직 이름 조회 함수뿐이고, 프로젝트를 한 번 돌아 조직별 `judgeable`·`unknownCount`와 (조직,플러그인) `adopted`를 모은 뒤 BR131.1의 두 분기로 줄을 낸다. O(프로젝트 + 조직 × 플러그인).
- **문 확장**(검토 M-1): `GovernanceDoor`에 `aidlcAdoption(snapshotId): Promise<AidlcAdoptionSummary>`를 더한다. 호출은 `listProjects()` 앞에 두어 스냅샷 확인 뒤의 "await 없음" 구간을 깨지 않고, 규칙 확산처럼 `decisions.view()`는 건너뛴다. 반환된 `snapshotId`가 지금 스냅샷과 다르면 기존 루프대로 다시 돈다.
- **가짜 문 확장**(검토 M-1, 위치 정정 R-2): 고칠 곳은 **셋**이다 — (1) `tests/u8-reports-analytics/fixtures/u8-setup.ts`의 `DoorOptions`에 요약을 받는 선택 필드를 더하고 가짜 `governance`에 `aidlcAdoption`을 더해 **계산하지 않고** 그 값(또는 기본 빈 요약)을 즉시 돌려준다, (2) `syntheticWorld()`는 `u8-setup.ts`가 아니라 **`tests/u8-reports-analytics/fixtures/synthetic.ts`(123행)**에 있으므로 그 반환형 `SyntheticWorld`에 2,000 프로젝트 × 플러그인 50개의 **결정적** 요약(시드 기반, 조직별 unknown 비율 고정)을 선택 필드로 더한다, (3) `scale.test.ts`의 `setupOf`가 그 값을 문 옵션으로 넘긴다. 세 곳 모두 선택 필드라 **기존 호출은 불변**이다.
- **캐시**: 기존 분석 캐시(키 `snapshotId|kind|from|to|today`, LRU 8)를 그대로 쓴다. 두 번째 요청은 문을 부르기 전에 끝난다.

## 2. 네 가지 측정 (NFR1.211·1.212·1.213·1.218)

| 무엇 | 어디서 | 한도 |
|---|---|---|
| 기존 규모 루프(NFR1.211) | `scale.test.ts`가 `ANALYTICS_KINDS`를 돌며 가짜 문으로 — 한 종류 더 돈다 | cold 1초·warm 100ms(불변) |
| 순수 접기(NFR1.212) | `tests/u21-polish-spread/server/plugin-spread.test.ts` — `AidlcAdoptionSummary`를 직접 만들어 2,000×50 접기만 | NFR1.211과 같은 한도 안 |
| 교차 순서 메모(NFR1.213) | 실제 U6를 연결한 앱에서 (가) /plugins 먼저 → 확산, (나) 확산 먼저 → /plugins 두 순서 모두 `aidlcBuilds` 1 | 횟수 1 |
| 첫 요청 실제 비용(NFR1.218) | `tests/u21-polish-spread/server/perf/spread.test.ts` — 실제 U6 + `synth-governance.ts`로 2,000×50 | **U16과 같은 값**: cold 1,000ms·warm 300ms·응답 4MB 이하, CI ×2 |

- NFR1.218 시험은 **`perf` 그룹**에 둔다(U15·U16·U9와 같은 단독 실행 그룹, `fileParallelism: false`) — 실제 U6를 끼운 시간 측정이라 바쁜 풀 옆에서 흔들린다.

## 3. 지연 묶음 (NFR10.211, 검토 M-2)

- 선례는 **U16의 `governance-plugins`**다(보고 네 탭은 지금 정적 import이고 지연되는 것은 차트·내보내기뿐).
- 경계: 새 폴더 `src/web/u8-reports-analytics/spread/`에 탭 본문을 두고, `ReportsPage.tsx`는 `React.lazy` 고정 `import()` 하나로 부른다(U16 `PluginsTabsBoundary`와 같은 꼴: Suspense + 오류 경계 + 다시 시도).
- 청크: **새 청크 `plugin-spread`** 하나로 둔다(기존 `report-charts`에 합치면 그 청크의 한도·"진입 정적 도달 불가" 검사 뜻이 흐려진다). `vite.config.ts`에 폴더 경로 판정 함수 + 그룹 하나, `scripts/check-bundle.mjs`의 `CHART_CHUNKS`에 `{name:'plugin-spread', limit}` 등록 — 그래서 **진입에서 정적으로 닿지 않음**과 **크기 한도** 둘 다 기존 검사가 그대로 잡는다. **순서(검토 R-3)**: `namedChunk`(79~86행)는 그 이름의 청크가 **정확히 하나**가 아니면 오류를 내므로, vite 그룹과 `CHART_CHUNKS` 등록을 **같은 변경에 함께** 넣고 임시 한도(U16의 `governance-plugins`와 같은 61,440B)로 시작한 뒤 **첫 빌드 실측으로 조인다**. 확정값과 근거는 코드 요약에(진입 한도 709,610B는 불변). **확정 기록(코드 생성 뒤, 검토 R-2)**: 실측 558B(탭 본문만 — Cloudscape 표 모듈은 진입에 이미 있음), 한도 **4,096B**(실측의 약 7배 여유, 의존성이 청크로 새면 단위 KB라 즉시 걸림). 새 청크의 첫 한도 확정이므로 "한도 낮추기 금지"와 무관하다.
- 진입에 남는 것: `ReportsPage.tsx`(탭 틀)·`paths.ts`·`messages.ts`·`api.ts`·형식 함수 — 청크 폴더 밖이라 판정에 걸리지 않는다.
- 중간 실측 1회: 분리 직후 `npm run build && node scripts/check-bundle.mjs`(기준 702,963B, 목표 순증가 +1,000B 이하).

## 4. 폭 판정 (NFR1.215)

- `ShellLayout`의 `useState(true)`를 **지연 초기화**(`useState(() => …)`)로 바꾸고 그 안에서 `matchMedia('(min-width: 1600px)')`를 **한 번만** 읽는다. 리스너는 등록하지 않는다. `matchMedia`가 없으면 펼침으로 떨어진다(NFR6.212).

## Assumptions & Open Questions

- 없음.
