# 성능 설계 — U16 플러그인 카탈로그·적용 현황

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.161~NFR1.166, NFR10.161), `functional-design/`(BR125~BR128, 캐시 슬롯 분리 필드), U19 `explorer-panel` 선례.

## 1. 판정·조립 비용 (NFR1.161~NFR1.163)

- **지연 메모 필드(검토 M-1)**: aidlc 판정은 슬롯 채움(`build()`)이 아니라 **첫 aidlc 요청 때** 계산해 같은 슬롯 객체에 매단다(`slot.aidlc` 선택 필드 — Judgement 인터페이스가 readonly이므로 슬롯 홀더 쪽에 둠). 키별 Promise 공유로 동시 첫 요청의 중복 계산을 막고, 슬롯 통째 버림 정책이 그대로 이 필드를 덮는다. 이후 aidlc 요청은 메모 값 직렬화만.
- 그래서 **쿼리 없는 cold 경로는 시간·메모리 모두 불변**(NFR1.163 성립 — aidlc를 요청하지 않으면 판정이 돌지 않음; 증명 시험은 쿼리 없음 바이트 동일 회귀와 같은 파일 `tests/u16-plugin-adoption/server/plugin-status-aidlc.test.ts`에 둠 — 검토 m-5, 파일명은 코드 생성에서 바뀌면 코드 요약에 기록). NFR1.166의 메모리 측정은 aidlc 요청 경로에서 잰다.
- 규모 시험 입력: NFR1.161=기존 200 fixture + aidlc 자료, NFR1.162=확장 fixture 2,000×50(`synth-governance.ts`의 `SynthOptions`에 **선택 파라미터 추가**: `pluginFolders`(폴더 수)·`pluginsPerFolder`·`stampRatio`/`selectionMix`(도장·pluginSelection 분포) — 전부 기본값 0/없음이라 **기존 호출 불변**; 2,000×50 케이스는 기존 사내 도구 열 `entries`를 **50으로 낮춰** 기존 판정 비용이 1,000ms 한도를 먼저 먹지 않게 함, 검토 m-3). 예비 측정은 코드 생성 Step 초반.

## 2. 지연 경계 (NFR10.161 — 검토 M1 설계)

- `PluginsPage`는 탭 틀(Tabs + 라우트)만 진입에 남기고, 탭 본문 묶음(카탈로그 Cards·적용 현황 표·사내 도구 표·양식)을 `React.lazy` 고정 `import()` 하나로 뗀다 — 청크 `governance-plugins`(vite 그룹 + `CHART_CHUNKS` 한도 61,440B 제안, 실측 확정).
- **청크 구성(검토 m-2 확정)**: 탭 본문은 새 폴더 `src/web/u6-governance/plugins-tabs/`로 모으고, vite 그룹 판별식은 그 폴더 경로 포함 여부 하나(`id`가 `src/web/u6-governance/plugins-tabs/`를 포함). **진입에 남는 공유 모듈**: `PluginsPage.tsx`(탭 틀), `format.ts`, `messages.ts`, `api.ts`, `StatusCell.tsx`, `AdoptionBadge`(GovernanceSlots가 진입에서 씀), `GovernanceSlots.tsx` — 이들은 청크 폴더 밖이라 판별식에 안 걸리고, `$initial`(priority -1)이 진입 공유를 붙잡는 기존 방식 그대로.
- 경계 래퍼(Suspense + 오류 경계 + 다시 시도)는 `src/web/u6-governance/` 안(U19 `ExplorerPanelBoundary` 방식). 청크는 진입에서 정적으로 닿지 않음(검사로 고정).
- 기존 화면 코드가 청크로 빠지므로 진입은 줄거나 중립(실패 조건: 한도). 중간 실측 1회(`npm run build && node scripts/check-bundle.mjs`) + 전후·청크 실측 기록.

## 3. 메모리 (NFR1.166)

- 분리 필드 적재 구조(검토 m-1 확정): 열 이름·버전·근거 문자열은 **값 집합 인턴**(같은 문자열은 참조 공유 — 플러그인 수십 개가 2,000행에 반복되므로), 프로젝트별 칸의 상태·버전 마크·유형은 **작은 정수 코드**(기존 슬롯의 `Uint8Array` 방식과 같은 꼴, 하니스 줄 단위).
- 측정 합산식은 기존 시험과 같은 `heapUsed + arrayBuffers`(`governance.memory.test.ts` 44행과 동일 — 타입 배열 몫을 놓치지 않음), gc 후 증가분 ≤ 10MB. 2,000×50 케이스를 그 파일에 추가.

## Assumptions & Open Questions

- [assumption] 61,440B 청크 한도는 제안값 — 실측이 더 크면 한도를 실측+여유로 확정(진입 한도와 무관한 새 청크 한도라 올림 금지 규칙과 충돌하지 않음; 확정값과 근거는 코드 요약).
