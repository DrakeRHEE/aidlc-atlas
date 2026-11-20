# 전달 파이프라인 — U45 u45-briefing-export-diff

> 입력:
> - 이 단위 NFR 설계
>   - `performance-design.md`: PD-1 차이 계산, PD-2 폴링, PD-3 구조 올리기, PD-4 높이 예산, PD-5 perf, PD-6 묶음, PD-7 문구
>   - `security-design.md`: SD-1 이스케이프, SD-5 메모리에만, SD-6 경계, ADR-U45-1
>   - `reliability-design.md`: RD-1 구조 수명, RD-3 던지지 않음
>   - `logical-components.md`: LC-1~LC-18
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e, Node 22·24, 45분, `npm ci`, `npm audit --audit-level=high`
>   - `vitest.config.ts`: perf 10파일, PATH_TARGETS 92
> - CI 상태: U34·U35·U43·U36·U42·U44 푸시는 결제 문제로 작업이 시작하지 못했다. 최신은 44499002695(U44, `b7ea39f`)다.
>
> **CI 설정 파일은 바꾸지 않는다.**

## 1. 파이프라인 모양

1. **기준선.** 고치기 전에 `npm test`, `npm run test:e2e`, `npm run build`를 돌리고, check-bundle을 Node 26·22·24로 돌린다. 같은 때에 잴 것: 샘플 모드 `u8-report-area` 높이(1440·900px, PD-4), `ExpandableSection`이 진입에 있는지(PD-6), U8을 다루는 가져오기 시험이 허용 목록 방식인지(SD-6).
2. **로컬 확인.** `npm run verify`를 돌린다.
3. **다시 재기.** Node 22·24로 진입·청크를 다시 재고 판정선과 직접 대조한다. `check-bundle.mjs`는 판정선을 강제하지 않고 709,610B 한도만 막기 때문이다. 이 컴퓨터에는 Node 26만 있으므로 `npm run build` 뒤 `npx -y node@22 scripts/check-bundle.mjs`·`npx -y node@24 scripts/check-bundle.mjs`로 돌린다(U44 코드 계획과 같은 방법, 검토 R-04). 받을 수 없으면 Node 26 숫자 + 약 600B로 판단하고, 여유가 1,000B보다 작으면 멈추고 알린다(team.md Testing Posture).
4. **커밋 전 CI 확인.** 최신 `main` 실행(44499002695)의 상태를 본다.
   - '시작하지 못함'은 작업 다섯이 모두 failure이고 단계가 0개인 경우다.
   - 그 상태가 이어지면 요청자에게 다시 묻는다. 길은 셋이다: 커밋·푸시, 커밋만, 기다림.
   - 돌고 있으면 `gh run watch`로 최대 60분 기다린다. 빨간색이면 `CI fixes:`로 먼저 고친다.
5. **푸시.** 작업 단위 커밋과 기록 커밋을 한 번에 푸시한다. 푸시 뒤 실행을 4단계와 같은 기준으로 확인한다. 시작하지 못하면 다음 기록 커밋에서 deferred-backlog CI 줄에 실행 번호(44499002695와 U45 실행)를 더한다. 시연 태그 `v0.5.0`은 CI가 녹색인 커밋에만 붙인다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 1단계 | 시험 3,626개·97.39%·e2e 257개(U44 뒤). 진입 Node 22·24 704,973B → 판정선 **705,473B**(+500, 요청자 NFR Q1 A). `briefing` 경로 15,345B | 녹색이 아니면 손대지 않고 알린다 |
| 린트 | `npm run lint` | 경계 메시지 56 그대로. 서버 `BRIEFING_PURE_FILES`에 `diff`(목록 이름만 늘어 메시지 수 그대로). u11 `report/`는 지금 `src/web/u11-briefing` 폴더 블록을 따른다. U8 → U3 `slots.tsx` 가져오기는 금지 목록 밖이다 | 고친다 |
| 시험+커버리지 | `npm test` | 줄 80% 이상, PATH_TARGETS 94(경로마다 95%). 새 두 경로는 U45 단독 실행(`npx vitest run --coverage tests/u45-briefing-export-diff`)으로 95% 이상(소유 단위가 자기 시험만으로 덮음, team.md Testing Posture) | 시험을 약하게 하지 않는다 |
| perf | 기존 perf | 10파일 그대로. U33 perf 파일에 두 줄(PD-5: 직전 찾기 + 차이 ≤ 20ms, 직전이 있는 done GET warm ≤ 300ms, FACTOR 2) | 한도를 올리지 않는다. 측정을 안정시켜 고친다(예열, 중앙값) |
| e2e | `npm run test:e2e` | 새 명세 하나(infrastructure-specification.md 3절). 보고 화면을 여는 기존 명세 일곱(U8 `reports.spec.ts`, U13 `charts.spec.ts`, U21 `spread-polish.spec.ts`, U25 `report-chips.spec.ts`, U38 `shared-components.spec.ts`, U41 `reports-cost.spec.ts`, U46 `empty-states.spec.ts`)이 그대로 녹색. 기준선 단계에서 이 일곱의 결과도 적는다(검토 R-02) | 고친다 |
| 묶음 | `check:bundle` + Node 22·24 다시 재기 | 아래 표 | 아래 표 |

**새 시험이 실제로 돌게 하기.** `vitest.config.ts` `include`에 두 줄을 더한다.
- server(node, `.test.ts`): `tests/u45-briefing-export-diff/server/**/*.test.ts`. 첫 두 줄은 `installNoNetwork()`다. 순수 시험(`diff.ts`, 웹 `report-section.ts`, Markdown 절 도우미)은 DOM이 필요 없으므로 여기에 `.ts`로 둔다(U42·U43·U44 선례).
- web(jsdom, `.test.tsx`만): `tests/u45-briefing-export-diff/web/**/*.test.tsx`. 부품 시험(보고 절 폴링·수명, 카드 차이)만 둔다.
- PATH_TARGETS 두 줄: `['src/server/u11-briefing/briefing/diff.ts', ['u45-briefing-export-diff']]`, `['src/web/u11-briefing/report/report-section.ts', ['u45-briefing-export-diff']]`.
- 코드 요약에 `npm test` 결과의 U45 시험 파일 수와 시험 수를 적는다.

**시험+커버리지에서 새로 도는 판정**
- 직전 찾기 갈래(시각, 같은 시각의 keyId, allDropped·같은 packHash 건너뜀, 다른 범위·언어 무시, 샘플 없음), 같은 안건 판정 표, 두 방향, 상한 5, '사람 N'·합계 빼기(NFR1.455·1.456, NFR2.456)
- done 두 갈래의 diff, 키 목록 정확 일치, 직전 요약 글자 0건, 가명표 LRU 순서, `diffFor` 던짐 → diff 없음·200, 두 탭 순서 둘(NFR2.455, NFR6.452)
- Markdown 절: 이스케이프 GFM 시험, 근거 id `^f-[1-9]\d{0,3}$`, 24줄 상한과 끝 줄 남음, `undefined`·null·구조 세 갈래(NFR2.451·2.452, SD-1)
- 보고 절: 일곱 상태 줄, 1초 폴링·깜빡임 없음·다시 읽기 때 직전 값, 서명(시간대 포함) 호출 수, 언마운트·재시도·언어 전환, 콘솔·저장소 0건(NFR1.454, NFR6.451, NFR2.454)
- `pageSlices` 두 줄(잰 높이 + 절 최악, 1440·900px), 문구 쌍(판정 글자 같음), 린트 시험(`diff.ts`의 `Date.now()`)
- check-bundle: `briefing-report` 줄, `forbid` 단언이 `briefing`·`anomalies`를 잡는 순수 시험, `isAnomaliesModule`이 `report/`를 빼는 시험(U43 `check-bundle-u43.test.ts` 방식)
- `git diff --stat package.json package-lock.json` 0줄(NFR7.451)

**시험+커버리지에서 기대값만 옮기는 시험**(functional-spec 6절)
- U8 `tests/u8-reports-analytics/web/export.test.ts`: `summaryMarkdown`에 `briefing`을 주지 않으면 지금 그대로다. 절이 붙는 기대는 새 시험에 둔다. 기존 기대값은 바뀌지 않을 것으로 보며, 바뀌면 이유를 적는다
- U8 `reports.test.tsx`: 시험 셸에 u11 등록이 없으면 자리가 비어 그대로다. 등록이 있으면 보고 영역에 자리 하나가 는다
- 모두 이유를 코드 요약에 적고 단언 수를 유지한다. 실제로 움직인 파일만 적는다

**묶음에서 보는 것**

| | 기준 | 넘으면 |
|---|---|---|
| (a) | 진입 ≤ **705,473B**(Node 22·24) | PD-6 후속: 도우미 합침 확인 → 멈추고 묻는다(안: 넘친 만큼 몫을 늘림) |
| (b) | `briefing-report` 경로 ≤ 4,096B, 경로에 `briefing`·`anomalies` 청크 없음(check-bundle 오류) | 문구 줄이기·매핑 합치기 → 멈추고 묻는다 |
| (c) | `briefing` 경로 ≤ 16,384B | PD-6 후속: `briefing-diff` 청크(vite 제외·그룹, check-bundle 상수·줄·`forbid: [anomalies]`) → 그래도 넘으면 멈추고 묻는다 |
| (d) | `report-export` 경로 ≤ 150KB, 진입 금지·서버 전용 글자 0건 | 고친다 |

## 3. CI 시간 어림

새 시험은 server 약 5파일, web 약 3파일, perf 두 줄, e2e 명세 하나(장면 약 7)다. verify는 +20초, e2e는 +35초로 어림한다(PDF·PNG 장면이 무겁다). perf 두 줄은 200항목 캐시를 세우는 데 +5~10초다.

## 4. 바깥 호출과 데이터

시험은 데모 데이터와 시험 파일 안의 지어낸 값(`page.route` 답, 200항목 캐시)만 쓴다. 바깥 모델·AWS·네트워크를 부르지 않는다.
