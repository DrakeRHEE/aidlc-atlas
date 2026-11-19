# 전달 파이프라인 — U44 u44-org-briefing

> 입력:
> - 이 단위 NFR 설계
>   - `performance-design.md`: PD-1 메모, PD-5 perf, PD-6 묶음, PD-7 토큰
>   - `security-design.md`: SD-4 시험 격리, SD-5 되돌리기, SD-6 경계
>   - `logical-components.md`: LC-1~LC-28, LC-12a·12b
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e, Node 22·24, 45분, `npm ci`, `npm audit`
>   - `vitest.config.ts`: perf 10파일, PATH_TARGETS 89
> - CI 상태: U34·U35·U43·U36·U42 푸시는 결제 문제로 작업이 시작하지 못했다. 최신은 44354997174, U42다.
>
> **CI 설정 파일은 바꾸지 않는다.**

## 1. 파이프라인 모양

1. **기준선.** 고치기 전에 `npm test`, `npm run test:e2e`, `npm run build`를 돌리고, check-bundle을 Node 26·22·24로 돌린다.
2. **로컬 확인.** `npm run verify`를 돌린다.
3. **다시 재기.** Node 22·24로 진입·청크를 다시 재고, 판정선과 직접 대조한다. `check-bundle.mjs`는 판정선을 강제하지 않고 709,610B 한도만 막기 때문이다.
4. **커밋 전 CI 확인.** 최신 `main` 실행(44354997174)의 상태를 본다.
   - '시작하지 못함'은 작업 다섯이 모두 failure이고 단계가 0개인 경우다.
   - 그 상태가 이어지면 요청자에게 다시 묻는다. 길은 셋이다: 커밋·푸시, 커밋만, 기다림.
   - 돌고 있으면 `gh run watch`로 최대 60분 기다린다. 빨간색이면 `CI fixes:`로 먼저 고친다.
5. **푸시.** 작업 단위 커밋과 기록 커밋을 한 번에 푸시한다. 푸시 뒤 실행을 4단계와 같은 기준으로 확인한다. 시작하지 못하면 다음 단위 기록 커밋에서 deferred-backlog CI 줄에 실행 번호를 더한다. 시연 태그는 CI가 녹색인 커밋에만 붙인다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 1단계 | 시험 3,548개·97.37%·e2e 251개(U42 뒤). 진입 Node 22·24 704,938B → 판정선 **705,238B**(+300, 요청자 NFR Q1 A). `briefing` 경로 13,968B | 녹색이 아니면 손대지 않고 알린다 |
| 린트 | `npm run lint` | 경계 메시지 56 그대로. 서버 `BRIEFING_PURE_FILES`에 `fact-drafts`·`org-pack`을 더한다(목록 이름만 늘어 메시지 수는 그대로). 웹에는 순수 목록이 없다. `org-line-state.ts`는 지금 `src/web/u11-briefing` 폴더 블록(바깥 호출 금지)의 적용을 받는다. 새 웹 블록은 메시지 수를 늘리므로 만들지 않는다(검토 R-05) | 고친다 |
| 시험+커버리지 | `npm test` | 줄 80% 이상, PATH_TARGETS 92(경로마다 95%). **U33 단독 실행(`npx vitest run --coverage tests/u33-briefing-thread`)으로 `fact-pack.ts`·`fact-drafts.ts` 둘 다 95% 이상**(검토 R-01). 그래서 org만 쓰는 코드는 `org-pack.ts`에 모은다. `fact-pack.ts`·`fact-drafts.ts`에는 갈래와 선택 인자만 두고, org만 지나는 줄은 둘을 합쳐 10줄 이하로 한다. 95%가 안 나오면 더 옮긴다 | 시험을 약하게 하지 않는다. 옮겨도 안 되면 멈추고 알린다 |
| perf | 기존 perf | 10파일 그대로. U33 perf 파일에 조직 항목 셋(GET·미리보기 cold 1,000ms·warm 300ms, 캐시 적중 300ms, FACTOR 2) | 한도를 올리지 않는다. 부분 예산 표(PD-4)로 원인을 찾는다 |
| e2e | `npm run test:e2e` | 새 명세 하나(LC-27). 새 명세가 순서를 단언한다: 리드 y < 조직 줄 y < 특이점 개수 y(지금 U32 장면은 개수가 리드와 히어로 사이인지만 봄). 기존 U39·U24 e2e 순서 단언(`u10-lead` → 히어로 → …)은 조직 줄 id를 담지 않아 그대로 녹색이어야 한다(검토 R-04) | 고친다 |
| 묶음 | `check:bundle` + Node 22·24 다시 재기 | 아래 표 | 아래 표 |

**새 시험이 실제로 돌게 하기.** `vitest.config.ts` `include`에 두 줄을 더한다.
- server(node, `.test.ts`): `tests/u44-org-briefing/server/**/*.test.ts`. 첫 두 줄은 `installNoNetwork()`다. **순수 시험은 여기에 `.ts`로 둔다.** 웹 순수 파일 `org-line-state.ts`의 시험도 여기다. DOM이 필요 없기 때문이다(U42·U43 선례, 검토 R-05).
- web(jsdom, `.test.tsx`만): `tests/u44-org-briefing/web/**/*.test.tsx`. 부품 시험만 둔다.
- 코드 요약에 `npm test` 결과의 U44 시험 파일 수와 시험 수를 적는다.

**시험+커버리지에서 새로 도는 판정**(검토 R-02)
- 묶음 메모 넷: 같은 정시 두 번째 요청에서 재료 모으기 0회, 스냅샷 바뀜 1회, 정시 넘김 1회, 언어만 바뀜 0회(NFR1.448)
- 다른 범위 동시 POST: 한도 잔여 1회, 조직·스페이스 `Promise.all` → 포트 1회, 다른 하나 count-limit(NFR1.449)
- 되돌리기 고정 사본: U36 판 `keyOf` 규칙 사본이 org 파일을 corrupt로 판정하고, 서비스 경로에서 그 파일만 지운다(NFR6.444)
- 판 3·기존 샘플 여섯 편 해시 그대로(NFR2.444), 조직 샘플 두 편 데모 글자 훑기·32KB 이하(NFR2.448)
- 로그 줄마다 키 목록 그대로·표본 글자 0건(NFR2.447·2.449)
- 5분 뒤 POST 0회, generating 동안 1초 타이머 하나(NFR1.444), 불러오는 중 한 줄(NFR1.443), 줄임 동작 두 갈래(NFR3.442)
- U36 셈 시험 표의 org 줄(NFR10.442), 규칙별 시험 표를 코드 요약에(NFR9.442)
- `git diff --stat package.json package-lock.json` 0줄(NFR7.441)

**시험+커버리지에서 기대값만 옮기는 시험**(functional-spec 8절, NFR 설계 LC-28, 검토 R-04)
- U36 `tests/u36-briefing-controls/server/sample-briefings.test.ts` 60: org 샘플을 버림 → 받음
- U36 샘플 수 6 → 8
- U33·U35 경로 시험의 닫힌 이름 목록(`scope`)
- U33 캐시 형식 시험(scopeKind org)
- 대시보드 레이아웃 단위 시험 셋: `tests/u39-screens-shell-dashboard/web/dashboard-layout.test.tsx`(순서 52~63, SLOT_OWNERS 128~130), `tests/u24-value-dashboard/web/dashboard-layout.test.tsx`(62), `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx`(56). 자리 `dashboard.org-briefing`이 순서에 들어간다.
- `tests/u32-anomalies/web/anomaly-count.test.tsx`: 대시보드 순서를 보는 단언이 있으면 옮긴다(Step 1에서 확인)
- U43 `tests/u43-space-status-glossary/web/team-status.test.tsx`(머리 id·tabIndex)
- 모두 이유를 코드 요약에 적고 단언 수를 유지한다. 실제로 움직인 파일만 적는다.

**묶음에서 보는 것**

| | 기준 | 넘으면 |
|---|---|---|
| (a) | 진입 ≤ **705,238B** | 멈추고 묻는다 |
| (b) | `briefing` 경로 ≤ 16,384B. NFR8.442(+700~1,100B)는 요구 단계 어림이고, PD-6(+1,000~1,400B)은 문구 15쌍을 넣은 설계 어림이다. 판정은 16,384B 하나다. 코드 요약의 전/후는 PD-6과 대조한다(검토 R-06) | 멈추고 묻는다. 새 청크는 만들지 않는다 |
| (c) | `anomalies` 경로 ≤ 16,384B | 멈추고 묻는다 |
| (d) | 진입 금지·서버 전용 글자 0건(조직 지시문·샘플 표지는 웹에 없음) | 고친다 |

## 3. CI 시간 어림

새 시험은 server 약 8파일, web 약 4파일, perf 항목 셋, e2e 명세 하나(장면 약 6)다. verify는 +25초, e2e는 +30초로 어림한다. 조직 perf 항목은 2,000 인텐트 세계를 한 번 더 세우므로 perf 프로젝트가 +10~20초다.

## 4. 바깥 호출과 데이터

시험은 데모 데이터와 시험 파일 안의 지어낸 값(사람 300명 세계 포함)만 쓴다. 바깥 모델·AWS·네트워크를 부르지 않는다.
