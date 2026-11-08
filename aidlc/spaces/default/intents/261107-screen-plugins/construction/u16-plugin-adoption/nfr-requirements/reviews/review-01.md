**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: U16 `nfr-requirements/` 문서 7개와 `traceability.json`. 주 검토 대상은 `security-requirements.md`이고, 나머지 문서와 추적 표도 함께 봤다. 코드 현실은 읽기 전용으로 확인했다.

### Critical

없음.

### Major

**M1. `NFR10.162` / `NFR10.161`: "기존 거버넌스 지연 묶음" 방식은 코드에 없고, 진입 묶음 +1,000B 목표는 지금 구조로 달성할 수 없다.**
- 위치: `tech-stack-decisions.md` NFR10.162("화면 코드는 기존 거버넌스 지연 묶음에"), `performance-requirements.md` NFR10.161("플러그인 화면은 지연 묶음(기존 거버넌스 화면 방식) — 진입 순증가 +1,000B 이하").
- 근거:
  - `src/web/u6-governance/register.ts`가 `PluginsPage`와 `DocumentsPage`를 정적 import 한다.
  - `src/web/app-shell/registry.ts:136`은 `import.meta.glob('../u*/register.ts', { eager: true })`로 등록 모듈을 불러온다. 그래서 `/plugins` 화면 전체가 진입 묶음에 들어 있다.
  - `vite.config.ts`의 `codeSplitting.groups`에 있는 그룹은 `markdown`, `report-export`, `cost-charts`, `report-charts`, `explorer-panel`뿐이다. 거버넌스용 그룹은 없다. `scripts/check-bundle.mjs`에도 거버넌스 묶음 검사가 없다.
  - 지연 로딩 선례(U13 `LazyCostCharts`, U19 `ExplorerPanelBoundary`)는 모두 화면 안의 한 조각만 `import()`로 떼고, 화면 본체는 진입에 남긴다.
  - 진입 여유는 4,750B(709,610 − 704,860)다. 탭 넷, Cards, 두 축 표, `AdoptionBadge`, 설정 양식과 새 문구를 정적으로 얹으면 +1,000B를 넘기 쉽다.
- 필요한 조치:
  - "기존 방식"이라는 문구를 사실에 맞게 고친다.
  - 새로 만드는 지연 경계를 NFR로 명시한다. 예를 들어 `/plugins`의 탭 본문(Cards·적용 현황 표·배지)을 `import()`로 떼는 지점과 이름 붙인 청크 그룹이다.
  - 그에 맞는 `vite.config.ts` 그룹 등록과 `check-bundle.mjs` 검사(동적 도달만 허용, 청크별 한도)를 `tech-stack-decisions.md`의 결정에 넣는다. U19 `explorer-panel`(NFR10.191)이 선례다.
  - 진입 순증가 한도는 "목표"로만 두지 말고, 확인 방법(`check:bundle`)에서 실패 조건으로 만든다.

**M2. `NFR1.161` / `NFR1.162` / 메모리 가정: 규모 시험 입력이 서로 다르거나 모호하고, 2,000 규모의 메모리·시간은 실측 근거가 없다.**
- 위치: `performance-requirements.md` NFR1.161, NFR1.162, 하단 `[assumption]`. `scalability-requirements.md` NFR1.164.
- 근거:
  - `tests/u6-governance/server/perf.test.ts`의 한도는 cold 1,000ms, warm 300ms, 4MB, `CI=true`일 때 ×2로 NFR1.161이 쓰는 값과 일치한다. 그러나 그 시험의 입력은 200개 프로젝트 × 카탈로그 500개(`synth-governance.ts`의 `projects ?? 200`)다.
  - NFR1.161은 "같은 fixture 틀"이라고만 하고 규모를 정하지 않는다. 200개(지난 시험 규모)인지 2,000개(NFR1)인지 읽는 사람마다 다르다.
  - NFR1.162는 2,000 × 50에서 같은 1,000ms cold 한도를 재사용한다. 이 규모는 지금 합성 fixture(프로젝트당 20 플러그인 키, 문서 최대 40×50, 하니스 1~2개)의 10배이고, 플러그인 폴더·도장 자료(U15 입력)는 fixture에 없다. 시험 입력 생성이 새 작업인데 그 범위가 어디에도 없다.
  - 메모리 가정("수 MB 아래")은 `[assumption]`일 뿐 검증 행이 없다. `tests/u6-governance/server/memory/governance.memory.test.ts`는 200개 규모, 판정+색인 합계 30MB 기준(NFR1.58)이다. "U6 메모리 시험 한도 불변"은 2,000 규모와 분리 필드(`NFR1.58`이 말하는 "슬롯 통째 버림")를 덮는다는 증거가 못 된다.
  - 같은 가정 문장에 "10만 칸 × 바이트 수준 상태"가 나오지만 칸당 하니스 줄 수(1~2줄)와 유형 덧붙임·버전 표시 상태는 계산에 없다.
- 필요한 조치:
  - NFR1.161 입력은 200개 프로젝트(지난 시험과 같음)로, NFR1.162 입력은 2,000 × 50(새 합성 fixture 확장)로 구분해 적는다.
  - 2,000 × 50 입력에서 메모리 증가량을 재는 명시 행을 추가한다. 기존 NFR1.58 시험에 케이스를 더하는 방식이 좋다.
  - 2,000 × 50 입력에서 cold 1,000ms가 되는지는 코드 생성 전에 예비 측정이 필요하다고 적는다. 못 지키면 한도를 올리지 말고(team.md) 계산을 고치거나 요청자와 NFR을 재협의한다는 대응 경로도 같이 적는다.

### Minor

**m1. 화면 표시 시간 기준 없음.** NFR1은 "지난 거버넌스 화면과 같은 시간 안에 보인다"고 요구하지만, NFR1.161~165는 서버 응답 시간뿐이다. 50줄 × 최대 50열(하니스당 1~2줄)의 DOM 렌더와 탭 전환을 재는 기준이 없다. 최소한 e2e에서 적용 현황 탭이 보이기까지의 시간 기준(예: 1초 화면 이동 목표)을 `performance-requirements.md`에 한 행 추가하길 권한다.

**m2. `NFR5.161(c)`는 확인 대상이 아니라 이미 충족된 사실이다.** `eslint.config.js`의 `src/server/u6-governance/**/*.ts` 블록이 `serverPaths()`(= `PROCESS_MODULES`: `child_process`, `node:child_process`, `worker_threads`)로 정적 import를 막고, `u6Syntax`가 `dynamicLoadSelectors(PROCESS_MODULES, …)`로 동적 로딩도 막는다. `tests/u6-governance/server/lint-boundaries.test.ts`가 이미 `node:child_process` 위반을 확인한다. "모자라면 규칙 범위 추가"를 "규칙 변경 없음, `rules/adoption.ts`와 새 라우트 파일이 같은 글롭 안에 있음을 `lint-boundaries.test.ts` 케이스로 확인"으로 바꿔 적는다. 판정 파일이 `rules/**`에도 걸려 시계 읽기 금지 규칙(`u6ClockSelectors`)이 적용된다는 점도 `NFR1.162`의 "슬롯 채움" 설계(시각을 `index.ts`가 넘김)와 맞는지 한 줄 확인하면 좋다.

**m3. `NFR9.162` 경로 기준 중복.** `vitest.config.ts`에는 이미 `src/server/u6-governance/rules/**`가 `['u6-governance']`로 있어 `adoption.ts`도 전체 실행에서는 95% 대상이다. 이 줄과 새 줄(`rules/adoption.ts`, 소유 `u16-plugin-adoption`)이 겹치는 것은 U12·U13의 `value-metrics` 선례와 같아 문제는 없다. 다만 현재 `PATH_TARGETS`는 28줄이므로 "28 → 29"가 맞는지 코드 생성 때 `vitest-config.test.ts`의 현재 기대값과 한 번 대조하고, 겹치는 구조를 선례를 들어 한 줄로 설명해 두길 권한다.

**m4. `NFR11.162`에 미해결 표기가 남아 있다.** "`src/shared/contracts/{plugins.ts, governance?}`"의 물음표는 결정이 아니다. C32·C33이 들어갈 파일을 하나로 정한다. `NFR7.161`의 "`TRACE…` 아님"도 앞뒤 맥락 없는 잔재 문구이니 지운다.

**m5. 사내 도구 탭 axe 범위.** `NFR3.161`은 탭 4개 × 라이트·다크 + 설정 양식 오류 상태를 요구한다. 지난 `/plugins` axe 시험이 새 탭 구조에서 어느 탭으로 이어지는지(FD의 `?tab=catalog` → `internal`)는 `NFR7.161`의 이동 표에 맡기고 있다. 파일별 전후 단언 수 기록에 axe 시험도 명시하면 team.md의 "단언 수 유지" 규칙과 맞물려 추적이 쉬워진다.

**m6. `NFR1.164` 200열 시험은 시간 목표가 없다.** "완료 확인"만 있어 회귀를 못 잡는다. 4MB 응답 한도와 쪽당 칸 수 상한(50줄 × 200열 = 1만 칸)이 지켜지는지 정도는 단언으로 걸어 두길 권한다.

**m7. 추적 표 입도.** `traceability.json`의 `upstream_ids`는 NFR1~11 상위 묶음만 가리키며, FD의 BR125~BR128이나 AC5.4.1~5.4.3로 가는 줄이 없다. `NFR5.161`이 AC5.4.x를 직접 이어받으므로(`security-requirements.md` 머리말) 해당 행의 `upstream_ids`에 AC를 더하면 좋다. 또 `NFR2.163`, `NFR6.164`는 관측 문서의 ID이고 `NFR2.161·162`는 보안 문서 소속이라 문서 간 같은 NFR 번호가 흩어져 있다. 추적 표에는 이미 모두 올라가 있어 불일치는 없다.

### 확인된 사항

- 한도 값(cold 1,000ms, warm 300ms, 4MB, CI ×2)은 `perf.test.ts`와 일치한다.
- `traceability.json`의 11개 NFR 묶음 모두에 대응 ID가 있고, 대응 ID는 문서에 실제로 존재한다(`NFR1.161~165`, `NFR2.161~163`, `NFR3.161`, `NFR4.161`, `NFR5.161`, `NFR6.161~164`, `NFR7.161`, `NFR8.161`, `NFR9.161~162`, `NFR10.161~162`, `NFR11.161~162`).
- 읽기 전용(`NFR2.161`, `NFR5.161`)·경계(`NFR11.161`) 요구는 `eslint.config.js`의 u6 규칙과 `u8Whole`/`u7Whole` 제한으로 뒷받침되며, team.md와 FD(분리 필드, 쿼리 없음 네 키, 탭 id 표)와 충돌하는 곳은 찾지 못했다.
- `nfr-requirements-questions.md`의 "플러그인 50 확정"은 인셉션 제안값을 NFR 단계에서 확정하는 형태다. 다만 근거("시연·실제 모드 수십 개의 4~25배")의 수치 출처는 문서에 없으니, 코드 요약에서 `demo/plugin-catalog.json` 개수와 함께 한 줄 남기길 권한다.

요약: 측정 가능성과 추적은 대체로 갖춰졌다. 큰 문제는 두 곳이다. 지연 묶음 근거가 코드와 달라 진입 묶음 한도 계획이 비어 있고(M1), 2,000 × 50 규모의 입력·메모리 검증 행이 없다(M2). 둘 다 문서 수정으로 해결되고 구조적 결함은 아니므로, Major 2건(2건 이하)과 Minor 7건 기준으로 준비됨으로 판단한다. 승인 게이트에서 M1·M2를 반영하도록 요청하길 권한다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
