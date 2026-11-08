**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

U21 NFR Design 산출물 7개를 상류(nfr-requirements, 앞 검토 M-1·M-2·m-1~m-6, functional-design, C39·C34)와 실제 코드에 대조했다. 앞 검토 Major 둘은 해소됐다. 다만 설정 메뉴 결정(열린 항목 2)이 설치된 Cloudscape에서 동작하지 않는다.

### Critical

**C-1. "`[다시 읽기]` 항목의 `description`"은 Cloudscape에서 효과가 없다.**
- 파일·행: `nfr-design/observability-design.md` "설정 메뉴의 마지막 읽기" 절, `nfr-design/logical-components.md` 위 표시줄 행.
- 근거: 설계가 인용한 `node_modules/@cloudscape-design/components/button-dropdown/interfaces.d.ts:335`의 `description?: string;` 바로 위 주석이 `@deprecated Has no effect.`이다. 23행도 "`description` ... **Deprecated**, has no effect"라고 적는다. 즉 화면에 그려지지 않고 접근성 트리에도 없다. 설계가 든 "스크린 리더가 읽는다", "`top-bar-last-read` test id를 그 설명 요소로 옮긴다"는 근거가 모두 성립하지 않는다. 그 test id를 붙일 DOM 요소 자체가 없다. 앞 검토 m-1이 "후보가 설치 버전에서 되는지 확인하라"고 한 바로 그 지점이다. 지금 `top-bar-last-read`는 `TopBar.tsx:154`의 막대 위 `span`이고, `top-bar.test.tsx:60·68`과 `ingestion.spec.ts:71`이 그 요소를 직접 읽는다.
- 요구 조치: 같은 인터페이스의 `Item.secondaryText`(327행, "라벨 아래 나타나는 추가 정보")처럼 실제로 그려지는 속성을 확인해 다시 고른다. 후보가 `secondaryText`이면 test id를 어떻게 붙일지(항목 `dataAttributes`가 어느 요소에 붙는지)와 메뉴가 열려야만 읽힌다는 점을 설계에 적는다. 어느 후보도 test id를 줄 수 없으면 "읽기 줄을 막대에 둔다"를 포함해 FD가 허용하는 다른 모양을 고른다. 열린 항목 2를 확인된 하나로 닫는다.

### Major

없음.

### Minor

- **m-1. `syntheticWorld()`의 위치가 틀렸다.** 설계(`performance-design.md` 1절, `scalability-design.md`, `logical-components.md` 시험 대역 행)는 `u8-setup.ts`의 `syntheticWorld()`라 쓰지만, 그 함수는 `tests/u8-reports-analytics/fixtures/synthetic.ts:123`에 있고 `scale.test.ts:8`이 거기서 가져온다. `u8-setup.ts`의 `DoorOptions`(136~148행)에는 요약을 받는 자리가 없다. 확장 대상이 `DoorOptions`+가짜 `governance`(209~215행)+`synthetic.ts`의 반환형(`SyntheticWorld`)과 `scale.test.ts`의 `setupOf`까지 걸치는 셋임을 적는다. 방향은 맞다: 가짜 문에 메서드를 더하고 선택 파라미터를 두면 기존 호출은 불변이다.
- **m-2. 새 청크 등록 순서가 명시돼 있지 않다.** `scripts/check-bundle.mjs:79-86`의 `namedChunk`는 이름이 붙은 청크가 정확히 하나가 아니면 오류를 낸다. 즉 `CHART_CHUNKS`에 먼저 등록하고 청크가 없으면 빌드가 깨지고, 한도는 실측 뒤에야 알 수 있다(U16 검토의 선후 문제와 같다). 설계는 "한도는 분리 직후 실측으로 확정"만 적었다. vite 그룹과 `CHART_CHUNKS` 등록을 같은 변경에 넣고, 임시 한도(U16처럼 60KB 안팎)로 시작해 첫 빌드 실측 뒤 조인다는 순서를 한 줄 더한다.
- **m-3. 확산 분기의 "기간 없음" 근거 문구.** `security-design.md` 1절은 "`PERIOD_ANALYTICS`에 넣지 않으면 저절로" 400이 난다고 쓰지만, 분석 배관은 `index.ts`에서 `takesPeriod = kind === 'bottleneck' || kind === 'quality'`로 직접 판정한다(`PERIOD_ANALYTICS`는 `shared/contracts/reports.ts:23`의 별도 상수). 결과(`period.ts:116-120`의 400)는 같지만 근거를 실제 판정 식으로 바로잡고, 새 종류를 `ANALYTICS_KINDS`와 `AnalyticsData`에 더하면서 이 식은 건드리지 않는다고 적는다.
- **m-4. 2,000×50 실제 U6 시험의 조직 정보.** `synthGovernance({projects: 2_000, pluginFolders: 5, pluginsPerFolder: 10, ...})`는 U16 perf가 이미 쓰는 꼴이라 가능하다. 다만 확산 줄은 `listProjects()`의 조직 이름이 필요한데, 이 생성기는 U6 원시 스냅샷만 만든다. 디렉터리 문(U3 또는 `u8-setup`의 대역)을 어떻게 맞추는지(조직 10개 구성)를 시험 설계에 한 줄 적는다.

### 확인된 사항

- **앞 M-1 해소**: `GovernanceDoor`에 `aidlcAdoption(snapshotId)`를 더하고(`index.ts:81-86` 확인), 호출을 `listProjects()` 앞에 두면 "await 없음" 구간(`index.ts` 약 273행 이후)이 깨지지 않는다. 가짜 문은 즉시 반환, 실제 비용은 별도 perf 시험(cold 1,000ms·warm 300ms·4MB, U16 `adoption.test.ts`의 값과 일치), 순수 접기는 요약을 직접 만들어 잰다. 세 가지가 분리돼 있다.
- **교차 순서 시험은 가능하다**: `u8App`이 `u6: U6Unit`을 돌려주고(`u8-setup.ts`의 `U8App`), `U6.governance.aidlcBuilds`는 공개 필드(`u6-governance/index.ts:781`)이며 U16 시험이 이미 같은 방식으로 읽는다(`plugin-status-aidlc.test.ts:329-346`).
- **앞 M-2 해소**: 선례를 `governance-plugins`로 바로잡았고 `vite.config.ts:109-205`에 판정 함수와 `$initial` 아래 그룹이 같은 꼴로 있다. `ReportsPage.tsx`는 탭 본문을 분기에서 정적 import로 그리므로(예: 163행) 한 탭만 `React.lazy`로 떼는 것이 가능하다. `CHART_CHUNKS` 등록 시 "진입 정적 도달 불가"와 크기 한도가 함께 적용된다(`checkChartChunks`).
- **지연 초기화 폭 판정**: `ShellLayout.tsx:192`는 `useState(true)`라 지연 초기화로 바꾸기 쉽고, `matchMedia` 스파이로 호출 1회·리스너 0회를 셀 수 있다. try로 감싸 펼침으로 떨어지는 설계도 맞다.
- **perf 그룹 편입**: `vitest.config.ts`의 server `exclude`와 `perf` `include`에 U16 perf가 이미 있어 같은 꼴로 한 줄씩 더하면 된다. `PATH_TARGETS` 31 → 32와 `vitest-config.test.ts:98`의 `toHaveLength(31)` 동기화 서술이 맞다.
- **열린 항목 4개**: 지연 청크·소유자(`PATH_TARGETS` 추가)·폭 판정은 하나로 정해졌고 근거가 맞다. 설정 메뉴 모양만 C-1로 다시 정해야 한다.
- **추적표**: 28개 ID가 상류(NFR1.211~218, NFR2.211~213, NFR3.211~214, NFR5.211, NFR6.211~215, NFR7.211, NFR8.211, NFR9.211~212, NFR10.211, NFR11.211, NFR1.68)와 모두 풀린다. NFR1.214·NFR1.68의 N/A(병목·품질 선형 시험을 건드리지 않음)는 타당하다. 다만 NFR3.212는 C-1이 해소되기 전까지 OK라 할 수 없다. NFR7.212·NFR7.213, NFR11.212, NFR9.211의 위험 항목(U18 900px e2e)은 추적표 ID 목록에 없고 상류의 해당 ID 존재 여부는 이번에 대조하지 못했다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-design/observability-design.md > 설정 메뉴의 마지막 읽기 | `[다시 읽기]` 항목의 `description`을 쓰기로 했지만 설치된 Cloudscape `button-dropdown/interfaces.d.ts:335`에서 `description`은 `@deprecated Has no effect`다. 그려지지 않고 접근성 트리에도 없어 `top-bar-last-read` test id를 붙일 요소가 없다. | 실제로 그려지는 속성(`secondaryText` 등)을 확인해 다시 고르고, test id 부착 방법과 메뉴를 열어야 읽힌다는 점을 적는다. 불가하면 막대에 남기는 모양으로 바꾼다. 열린 항목 2를 확인된 하나로 닫는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-design/performance-design.md > 1절 가짜 문 확장 | `syntheticWorld()`는 `u8-setup.ts`가 아니라 `tests/u8-reports-analytics/fixtures/synthetic.ts:123`에 있고, `DoorOptions`에는 요약 자리가 없다. | 확장 대상을 `DoorOptions`·가짜 `governance`·`synthetic.ts` 반환형·`scale.test.ts`의 `setupOf`로 정정한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-design/performance-design.md > 3절 지연 묶음 | `check-bundle.mjs`는 이름이 붙은 청크가 정확히 하나가 아니면 오류인데, 등록과 한도 확정의 선후가 적혀 있지 않다. | vite 그룹과 `CHART_CHUNKS` 등록을 같은 변경에 넣고 임시 한도로 시작해 첫 빌드 실측 뒤 조인다는 순서를 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-design/security-design.md > 1절 입력 검사 | `from`·`to` 400의 근거를 `PERIOD_ANALYTICS`로 적었지만 `index.ts`는 `takesPeriod`를 두 종류 직접 비교로 판정한다. | 근거를 실제 판정 식으로 바로잡고 이 식을 건드리지 않는다고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-design/scalability-design.md > 실제 U6 케이스 | 원시 스냅샷 생성기만으로는 확산 줄에 필요한 조직 이름(디렉터리 문)이 채워지지 않는다. | 조직 10개 구성을 디렉터리 쪽에서 어떻게 맞추는지 시험 설계에 한 줄 적는다. | New |
