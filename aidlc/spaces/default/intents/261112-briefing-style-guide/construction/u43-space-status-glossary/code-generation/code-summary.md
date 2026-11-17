# 코드 요약 — U43 u43-space-status-glossary

> 계획: `code-generation-plan.md`(Testing Contract `d3ee01a3…`, test-after). 단계 1~14 모두 체크.
> 설계 입력: 기능 설계 BR431~BR439, NFR 요구 여섯, NFR 설계 PD-1~PD-6·SD-1~SD-7·RD-1~RD-5, 인프라 설계 `cicd-pipeline.md` 1·2절.
> 바깥 모델·AWS·네트워크는 부르지 않았다. 새 의존은 없다(`package.json` 차이 0줄). 데이터는 데모와 시험 안에서 지어낸 값뿐이다.

## 1. 만든 것

| 층 | 파일 | 내용 |
|---|---|---|
| 계약 | `src/shared/contracts/anomalies.ts` | C49 `SpaceStatus`·`SpaceStatusCounts`·`SpaceStatusList` |
| 계약 | `src/shared/contracts/briefings.ts` | `Fact.termId?`, `BriefingEvidence.termId?`. `*_REQUIRED_FIELDS`는 그대로 |
| 공유 순수 | `src/shared/glossary/glossary.ts` | `GLOSSARY = { marker: 'atlas-glossary-v1', terms }` 여섯 줄(BR436.1 표 그대로), `GLOSSARY_IDS`, `TermId` |
| 공유 순수 | `src/shared/glossary/term-of-source.ts` | 출처 → termId 표, `termOf(source, known)`. 용어집에 없는 id는 `undefined`(BR438.2) |
| 서버 순수 | `src/server/u11-briefing/anomalies/space-status.ts` | 막힘(BR431.1), 첫 특이점(버킷 `[0]`), 오래됨, 순서 넷(BR434.1) |
| 서버 | `anomalies/service.ts` | 메모에 `spaceCounts`·`inProgressKeys`·`statuses`. `pending` 약속 공유(PD-1), `spaceStatuses()`(`withStableSnapshot`) |
| 서버 | `anomalies/routes.ts` | GET `/anomalies/spaces`. 쿼리 키가 있으면 400 `query`, `{ data, meta }`, `no-store` |
| 서버 | `briefing/fact-pack.ts` | `draft()`에서 `termOf` 한 줄, `FACT_PACK_SCHEMA_VERSION` 3 |
| 서버 | `briefing/service.ts` | 화면 응답의 근거 줄에 `termId`(캐시 항목에는 없음, 코덱 판 2 그대로) |
| 웹 진입 | `app-shell/visual/GlossaryPopover.tsx` | Popover + `inline-icon` 단추, 모듈 수준 지연 불러오기 기억, 실패 시 지움 |
| 웹 청크 | `app-shell/visual/glossary-text.tsx` | 웹에서 용어집을 가져오는 유일한 파일(`glossary` 청크) |
| 웹 진입 | `HeroMetricCard.tsx`·`MetricCard.tsx` | `labelAddon?`(라벨 스팬 밖, 바로 뒤) |
| 웹 | `HeroSlot.tsx`, u10 `boundary.tsx`(`LeverageCellFrame`), `GovernanceAssuranceCard.tsx`(`Header` `info`), `BriefingSentence.tsx` | 펼침 단추 자리 넷 |
| 웹 청크 | `u11-briefing/anomalies/TeamStatus.tsx` | 팀 상황 카드(`anomalies` 청크) |
| 웹 | u11 `boundary.tsx`·`register.ts`·`part-messages.ts`, u3 `slots.tsx`·`Dashboard.tsx` | `dashboard.team-status` 자리·등록·문구, 대시보드 맨 아래 자리 |
| 도구 | `eslint.config.js`, `vitest.config.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `scripts/check-bundle.d.mts` | 경계 둘, include 둘, PATH_TARGETS 84, `glossary` 그룹, `GLOSSARY_*`, 진입 표지 |

## 2. 결정과 편차

1. **진입 판정선 705,769B(요청자 A, +750B 몫).** 첫 빌드의 Node 22·24 측정이 705,737B였다. 처음 판정선 705,419B(기준 + 400B)를 318B 넘어 Step 13(a)에서 멈추고 물었다. 요청자가 A(몫을 +400B에서 +750B로 넓힘, 코드 변경 없음)를 골랐다(2026-11-17). 변경 줄은 lead가 NFR8.431, PD-2, `cicd-pipeline.md` 2절에 썼다. 어림(+370~550B)보다 큰 까닭은 진입 JS가 늘어서다(445.0 → 445.7 KB gzip, CSS는 그대로). 늘어난 것은 단추와 지연 불러오기 기억, 문구 ko·en, `labelAddon`, 히어로 대응 표, 자리 줄들이다.
2. **BR438.1 출처는 여섯이다.** 계획의 "출처 일곱"은 개수만 틀렸다. 표의 여섯 줄 그대로 구현했다.
3. **최악 묶음 40,000토큰 시험의 자리.** U35 `wire-request.test.ts` 대신 U43 `fact-pack-terms.test.ts`에 두었다(시험 안내 표의 자리). U35의 기존 최악 시험도 termId가 실린 판으로 녹색이다.
4. **U33 시험은 판·해시를 글자로 단언하는 곳이 없다.** 그래서 옮긴 기대값이 0건이다(U34만 판 2 → 3).
5. **`labelAddon` 앞에 공백 글자를 두지 않았다.** 처음엔 공백 글자를 두었는데, U40 KPI 라벨 `textContent`가 '지렛대 '가 되어 기존 시험이 깨졌다. 그래서 공백 없이 단추만 둔다(DeltaChip 선례). 근거 줄도 같다. 기존 시험의 기대값은 하나도 바꾸지 않았다.
6. **`/anomalies/spaces`의 쿼리 판정.** `URLSearchParams`의 키가 하나라도 있으면 400이다. 빈 `?`는 키가 없어 통과한다(SD-1 "키가 하나라도").
7. **`spaceRefsOf`는 같은 스페이스 키를 한 번만 넣는다.** 중복 프로젝트의 둘째 사본은 카드를 더하지 않는다.
8. **심각도 배지 색.** high는 `verdict.not-met`, medium은 `verdict.unverified`, low는 `neutral`이다(브리핑 판정 배지의 엷은 색 선례). 배지 글자가 심각도를 말한다.
9. **콘솔 경고 이름 둘.** 화면 쪽에 `u43-glossary-failed`(풀이 청크 실패)와 `u43-team-status-failed`(useResource `failureLog`)가 생겼다. 둘 다 오류 이름만 남긴다. 서버 로그 줄은 새로 없다(NFR2.434, OD-1).
10. **`scripts/check-bundle.d.mts`에 형 두 줄을 더했다.** U43 시험의 타입 검사에 필요해서다.
11. **CSS·색·간격.** 새 날 값은 없다. `ColumnLayout minColumnWidth={240}`은 HeroSlot의 `300`과 같은 컴포넌트 속성이다.
12. **열린 질문.** 데모의 스페이스 이름은 대부분 `default`라 카드 이름이 겹쳐 보인다. 설계(BR435.1·라벨 = 스냅샷 스페이스 표시 이름)대로 두었고, Build and Test 캡처 점검 때 요청자가 본다.

## 3. 묶음 전/후

| 항목 | 기준(Node 22·24) | 뒤(Node 22·24) | 기준(Node 26, 참고) | 뒤(Node 26) | 판정 |
|---|---|---|---|---|---|
| 진입 | 705,019B | **705,737B** (+718) | 704,322B | 704,867B (+545) | 판정선 705,769B(요청자 A, +750B 몫) 안. 도구 한도 709,610B |
| `anomalies` 경로 | 3,443B | 4,107B | 3,420B | 4,070B | ≤ 16,384B |
| `briefing` 경로 | 9,073B | 9,768B | 8,998B | 9,688B | ≤ 16,384B, 여유 6,616B ≥ 4,096B → `team-status` 청크로 떼지 않음 |
| `glossary` 청크 | - | 991B | - | 987B | ≤ 4,096B |
| 진입 표지 | - | 0건(5개 금지 문자열) | - | 0건 | 통과 |
| 서버 전용 문자열 | 0건 | 0건(39 JS 파일) | | | 통과 |

## 4. 시험

| 항목 | 기준(Step 1) | 뒤 |
|---|---|---|
| `npm test` | 528파일 3,313개, 줄 97.26% | 541파일 **3,379개**, 줄 **97.28%** |
| `npm run test:e2e` | 232개 | **237개**(새 명세 1파일 5개) |
| `npm run verify` | - | **종료 코드 0** |
| 경계 메시지 | 54 | **56**(용어집 순수 블록 1, 웹 용어집 가져오기 금지 1) |
| PATH_TARGETS | 81 | 84 |
| perf 파일 | 10 | 10(U32 파일에 항목 둘) |

**새 시험:** server 9파일 44개, web 4파일 19개, e2e 1명세 5개, U32 perf 항목 2.

**경로 커버리지(U43 한정 실행 `npx vitest run --coverage tests/u43-space-status-glossary`, 줄):**
- `space-status.ts` 100%(가지 93.75%)
- `glossary.ts` 100%
- `term-of-source.ts` 100%
- 전체 80% 임계만 실패(30.95%)했다. 단위 한정 실행이라 예상된 일이고, 시험 실패가 아니다.

**소유 단위 실행(`tests/u32-anomalies tests/u33-briefing-thread`, 줄):**
- `detect.ts` 100%, `anomalies/service.ts` 98.42%, `fact-pack.ts` 100%, `briefing/service.ts` 94.37%
- `anomalies/routes.ts`는 84.37%다. U43이 더한 새 라우트 줄은 U43 시험(`routes-spaces.test.ts`)이 덮는다. 이 파일은 PATH_TARGETS에 없다.

**perf 중앙값(로컬, 5회, 예열 1회):**
- `/anomalies/spaces` cold 34.9ms·warm 0.1ms(한도 1,000·300ms, CI ×2)
- 응답 200스페이스 116,391B(한도 200KB)
- `/anomalies`와 동시 호출 시 계산 1회
- U32 기존 항목: org cold 38.2ms·warm 0.3ms

**최악 사실 묶음:** termId가 실린 판도 `estimateTokens` ≤ 40,000이다(intent·space 두 범위).

### 기존 시험 단언 수 전/후

| 파일 | 전 | 뒤 | 바뀐 것과 이유 |
|---|---|---|---|
| `tests/u32-anomalies/server/service.test.ts` | 18 | 18 | 가져오기 목록에 `./space-status.ts`(표 밖, 기대값만) |
| `tests/u32-anomalies/server/routes.test.ts` | 21 | 21 | 없음 |
| `tests/u32-anomalies/server/lint-boundaries.test.ts` | 14 | 14 | 메시지 수 54 → 56 |
| `tests/u32-anomalies/server/check-bundle-anomalies.test.ts` | 17 | 17 | 없음 |
| `tests/u32-anomalies/server/perf/anomalies.perf.test.ts` | 12 | 19 | 기존 단언 그대로, U43 항목 둘(+7) |
| `tests/u31-read-robustness/server/boundaries.test.ts` | 15 | 15 | 메시지 수 54 → 56 |
| `tests/u33-briefing-thread/server/{fact-pack,key-codec,contracts}.test.ts` | 49 / 24 / 17 | 49 / 24 / 17 | 없음(판·해시 글자 단언 없음) |
| `tests/u34-briefing-privacy/server/fact-pack-privacy.test.ts` | 32 | 32 | 판 2 → 3 |
| `tests/u34-briefing-privacy/server/demo-world.test.ts` | 12 | 12 | 없음. `fixtures/pack-scan.ts` 자리 표에 `termId`(값은 용어집 id 여섯) |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 17 | 17 | 고정 빌드에 `glossary` 청크(표 밖) |
| `tests/u28-visual-polish/server/check-bundle-theme-values.test.ts` | 18 | 18 | 진입 금지 문자열 4 → 5(표 밖) |
| `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts` | 8 | 8 | 없음 |
| `tests/u35-bedrock-client/server/check-bundle-u35.test.ts` | 10 | 10 | 없음 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 115 | 122 | 84곳, U43 한정 실행 시험 하나 더함 |
| 화면(히어로 U10·U12·U18·U25·U38·U39, KPI U24·U40, 근거 줄 U33) | 26·42·78·29·9·21 / 67·32 / 32·9 | 같음 | 기대값 변경 없음 |
| `tests/e2e/u38-shared-components/shared-components.spec.ts` | 34 | 34 | 없음(히어로 136px 녹색) |
| `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts` | 62 | 64 | 팀 상황 컨테이너가 조직 줄 아래 ≥ 19.5px(+2) |

## 5. 데모 스페이스 카드 값 (샘플 모드, 서버 시험의 출력)

`진행 중/완료/막힘`과 첫 특이점 순서다.

| # | 스페이스 | 진행 중/완료/막힘 | 첫 특이점 |
|---|---|---|---|
| 1 | `github.com/demo-data/insights/default` | 1/2/1 | stage-dwell, high |
| 2 | `github.com/demo-platform/billing/default` | 1/1/1 | stage-dwell, high |
| 3 | `github.com/demo-platform/orders/default` | 1/1/1 | decision-pending, high |
| 4 | `github.com/demo-platform/orders/payments` | 1/0/1 | stage-dwell, high |
| 5 | sandbox `default` | 1/0/1 | stage-dwell, medium |
| 6 | `github.com/demo-platform/studio/default` | 1/0/0 | unnamed-approval, medium |
| 7 | sandbox `experiments` | 0/0/0 | 없음(빈 문구) |

수는 팀 상세 목록 API의 `status` 필터 합계와 같다(`service-spaces.test.ts`).

## 6. CI 어림

새 시험은 server 9·web 4파일이고 e2e는 5개(로컬 약 8.5초)다. verify +40초, e2e +30초 어림은 그대로 둔다. CI 설정 파일은 바꾸지 않았다. 커밋·푸시와 CI 확인은 lead가 `cicd-pipeline.md` 1절대로 한다.

## 7. 지킴 규칙 어김

1. 아무것도 쓰지 않는 빈 `python3` heredoc 명령을 한 번 실행했다. 쓰기 없이 `python3 -c 1`을 한 번 더 실행했다(명령 줄에 딸려 들어감). 만든 파일은 없다.
2. 기준선 e2e가 도는 동안 `src/web/u11-briefing/part-messages.ts`를 고쳤다. 그 e2e는 이미 빌드된 `dist`로 돌았고 232개 모두 통과했다. verify가 도는 동안에는 아무 파일도 고치지 않았다.
3. server 시험 4개를 먼저 쓴 뒤 runner include를 더했다. 그래서 "no test files" 확인은 web 폴더에서만 했다.

## 8. 코드 검토 반영 (2026-11-17, 판정 READY, Minor 5)

검토 파일은 `reviews/review-01.md`다. 아래 넷은 고쳤고 하나는 기록으로 남겼다. 고친 곳은 모두 지연 청크(`glossary`·`anomalies`)와 서버·린트·시험이라 진입은 바뀌지 않는다. 숫자는 체크포인트 verify로 다시 잰다.

| # | 지적 | 한 일 |
|---|---|---|
| 1 | 웹이 `termId`를 단언만 해서, 표에 없는 id면 빈 풀이가 열린다 | `glossary-text.tsx`의 `GlossaryText`가 빈 줄 대신 '이 지표의 풀이가 아직 없습니다.' / 'No explanation for this metric yet.'를 보인다. `glossary` 청크 안이라 진입은 그대로다. 웹 시험 하나를 더했다(ko·en). 계약 타입은 넓은 `string` 그대로 둔다. 옛 서버의 값도 받아야 하기 때문이다. |
| 2 | 린트가 `glossary-text.tsx` 자체의 정적 가져오기를 막지 않는다 | `glossaryWebStatic` 묶음에 `**/glossary-text`·`**/glossary-text.tsx`를 더했다. 메시지가 같아서 경계 메시지는 **56개 그대로**다. `GlossaryPopover`의 `import()`와 `typeof import()`는 이 규칙이 보지 않는다. 린트 시험 하나를 더했다. `visual/index.ts` 재수출, anomalies·briefing 정적 가져오기는 실패하고, 지연 불러오기는 통과한다. `npx eslint src/web src/server/u11-briefing tests/u43-space-status-glossary` 녹색. |
| 3 | 같은 이름 스페이스 카드 링크를 보조기기가 구분하지 못한다(데모 `default` 다섯) | 카드 링크에 `ariaLabel`을 주었다. 값은 `teamLinkName`(보이는 이름 + 괄호 안 프로젝트 키, 스페이스 키의 마지막 `/` 앞)이다. 보이는 이름이 먼저 와서 WCAG 2.5.3을 지킨다. 언어와 상관없는 글자라 문구 키는 없다. 화면 시험에 역할 이름 단언 하나를 더했다. 보이는 카드 이름이 겹쳐 보이는 문제(2절 12번)는 그대로 Build and Test 캡처 점검에서 요청자가 본다. |
| 4 | `spaceRefsOf`가 색인에 없는 스페이스를 조용히 뺀다 | 주석을 달았다. U3 디렉터리 목록에 없는 스페이스는 팀 페이지가 404라 카드를 주지 않고, U32 `spacesOf`와 같은 가드다. 서비스 시험 하나를 더했다(색인에서 `alpha/empty`를 빼면 카드 둘). |
| 5 | 진입 판정선 705,769B와 실측 705,737B 사이가 32B다 | 코드는 그대로다. 다음 단위의 판정선은 그 단위 코드 생성 첫 단계에서 잰 **새 기준(지금 705,737B) + 그 단위 몫**이라, 32B가 다음 단위로 넘어가지 않는다(U36 +400, U42 +500, U44 +128). 도구 한도 709,610B까지는 3,873B가 남는다. 푸시 뒤 CI가 돌면 그 실행의 진입 숫자를 deferred-backlog CI 줄에 남긴다. 지금은 결제 문제로 CI가 시작하지 못한다. |

**검토 반영 뒤 체크포인트 verify(2026-11-17 07:40~07:51 UTC):** 종료 코드 0이다.
- 시험은 3,379개에 새 시험 셋을 더해 3,382개다. verify 출력은 증명 파일에 해시로만 남아, 개수는 더한 시험 수로 셌다.
- 줄 커버리지 97.29%(`coverage/coverage-summary.json`), e2e 237개는 그대로다.

| 항목 | Node 22·24 | 판정 |
|---|---|---|
| 진입 | 705,738B | 판정선 705,769B 안. 앞 측정보다 +1B, 진입 파일 이름 해시 차이 |
| `anomalies` 경로 | 4,152B | ≤ 16,384B |
| `briefing` 경로 | 9,811B | ≤ 16,384B, 여유 6,573B ≥ 4,096B |
| `glossary` 청크 | 1,062B | ≤ 4,096B |
| 진입 금지 문자열·서버 전용 문자열 | 0건·0건 | 통과 |

**lead의 지킴 규칙 어김:** 검토 반영 시험을 돌릴 때 `npx vitest run ... 2>&1 | tail -25`를 한 번 썼다. 파일 쓰기는 없었다(표준 오류를 표준 출력으로 합친 것뿐). 그 뒤로는 쓰지 않았다.
