# 논리 구성 요소 — U44 u44-org-briefing

> 입력: 이 단위 성능·보안·규모·신뢰성·관측 설계, 기능 설계(`functional-spec.md` 6.3절), 계약 C50~C55·C59, 지금 코드 조사(2026-11-19)

## 서버

| LC | 파일 | 바꾸는 것 | 규칙·설계 |
|---|---|---|---|
| LC-1 | `src/shared/contracts/briefings.ts` | `BriefingScopeKind`에 org, `BriefingScopeRef.key` 선택, `FactPack.scope.kind` org, `FACT_LIMITS.org` 150, `FACT_SUBJECT_KINDS` org, `BriefingRequest.scope?: 'org'`. 필수 필드 목록 그대로 | BR449.1 |
| LC-2 | `briefing/routes.ts` | `scopeFrom`에 `scope` 갈래(SD-1), 닫힌 질의·본문 이름에 `scope` | BR441.1 |
| LC-3 | `briefing/service.ts` | 범위 형 org, `placeOf` org 갈래, 응답 scope의 key 지움, 조직 묶음 메모(PD-1, `clearMemo` 포함), `keyOf`·요청·토큰이 `promptFor(kind)`를 씀 | BR441.2~441.4, BR443.1 |
| LC-4 | `briefing/key.ts` | 바뀌지 않음(값만 org) | BR441.3 |
| LC-5 | `briefing/cache-codec.ts` | `keyOf`가 scopeKind org를 받음 | BR445.1, SD-5 |
| LC-6 | `briefing/materials.ts` | org 갈래(전부 인텐트, 합계 입력, 스페이스별 가장 긴 대기, `spaceStatusesAt` 문 호출, 일관성 대조 목록), `scopeStaleAsOf` org | PD-2·PD-3, BR442.3·442.8 |
| LC-7a | `briefing/fact-drafts.ts`(새, 순수, PATH_TARGETS, 소유 u33-briefing-thread) | `fact-pack.ts`에서 옮겨 내보냄: `Draft`, `draft()`, `limitLayers`, 결정·비용 사실 도우미, subject를 받는 합계 도우미(상태 접미사 선택). 동작·이름 그대로 | 검토 R-01 |
| LC-7 | `briefing/org-pack.ts`(새, 순수, PATH_TARGETS, 소유 u44-org-briefing) | `fact-drafts.ts`만 가져옴. `orgLayersOf(input)` → 층 1(합계 ≤ 18)과 [층 2 특이점, 층 3 스페이스 요약], 스페이스마다 후보 라벨 둘 | BR442.1~442.5 |
| LC-8 | `briefing/fact-pack.ts` | `FactPackInput`에 org 갈래. org면 `orgLayersOf` → 층 1 보호 자르기 → 후보 라벨을 이름표 묶음에 넣음 → 최종 글자로 라벨 고르기(PD-3). `FACT_SOURCES`에 둘 | BR442.4·442.7 |
| LC-9 | `briefing/prompt.ts` | `promptFor(kind)`, 조직 판 'u44-1'과 조직 지시문. 기존 상수 그대로 | BR443.1 |
| LC-10 | `briefing/sample-briefings.ts`, `demo/briefing-samples.json` | org 샘플(key 'org') 받음, 두 편 더함 | BR444.1 |
| LC-11 | `anomalies/service.ts` | `spaceStatuses(options?: { asOf?: string })`(PD-2). 인자 없으면 지금 그대로 | BR442.3 |
| LC-12 | `src/server/main.ts` | 바뀌지 않음(같은 특이점 서비스를 문으로 넘김). 확인만 | PD-2 |
| LC-12a | `eslint.config.js` | `BRIEFING_PURE_FILES`에 `fact-drafts`·`org-pack`. 메시지 수 56 그대로. 웹에는 순수 목록이 없고, `org-line-state.ts`는 지금 `src/web/u11-briefing` 폴더 블록을 따른다. 새 웹 블록은 만들지 않는다(변경 2026-11-19, 인프라 설계 검토 R-05: 새 블록은 메시지 수를 늘림) | SD-6 |
| LC-12b | `vitest.config.ts` | include 두 줄(`tests/u44-org-briefing/{server,web}`), PATH_TARGETS 89 → 92(`fact-drafts.ts` u33, `org-pack.ts` u44, `org-line-state.ts` u44) | NFR9.441 |

## 웹

| LC | 파일 | 청크 | 바꾸는 것 | 규칙·설계 |
|---|---|---|---|---|
| LC-13 | `u11-briefing/boundary.tsx` | 진입 | `DashboardOrgBriefingPlace`(LazyPlace, 조직 줄 부품을 불러옴), 범위 형에 `{ org: true }` | BR446.1, NFR8.441 |
| LC-14 | `u11-briefing/register.ts` | 진입 | 자리 `dashboard.org-briefing` 등록 | BR446.1 |
| LC-15 | `u3-hierarchy-people/slots.tsx`, `Dashboard.tsx` | 진입 | SLOT_OWNERS 줄, 자리 순서 lead → org-briefing → lead-anomalies | BR446.1 |
| LC-16 | `u11-briefing/briefing/use-briefing.ts` | briefing | 범위 형 org 갈래, `scope=org` 경로·본문·자원 키 | BR446.5 |
| LC-17 | `u11-briefing/briefing/BriefingSlot.tsx` → `BriefingPanel.tsx`(새) | briefing | 슬롯은 훅을 부르고 결과를 패널에 넘김. 패널은 속성 셋을 받는다. 훅 결과, `headingLevel`, 대체 목록 `fallback: ReactNode`다. 패널은 카드·모달을 그리고, 카드가 없거나(꺼짐·불러오는 중) done이 아닐 때 `fallback`을 그린다(지금 슬롯 동작). 슬롯은 `fallback`으로 지금 `AnomalySlot scope=…`를 넘긴다. 조직 줄은 `AnomalySlot scope={null}`(조직 특이점 목록, BR447.1)을 넘긴다. `AnomalySlot`은 이미 `briefing` 경로에 있는 `anomalies` 청크라 바이트가 늘지 않는다(검토 R-09) | BR446.5·447.1 |
| LC-18 | `u11-briefing/briefing/BriefingCard.tsx` | briefing | `headingLevel` 속성(기본 2), 머리 span에 `useId()` id | BR447.1, SD-7 |
| LC-19 | `u11-briefing/briefing/OrgBriefingLine.tsx`(새) | briefing | 조회 하나 소유, 펼침, 팀 링크(SD-7), 불러오는 중 한 줄 | BR446.2~446.6 |
| LC-20 | `u11-briefing/briefing/org-line-state.ts`(새, 순수, PATH_TARGETS) | briefing | GET 답 → 줄 상태(9)·dataChanged·링크 유무 | BR446.2 |
| LC-21 | `u11-briefing/briefing/briefing-messages.ts` | briefing | 문구 15쌍(성능 설계 PD-6 내역, 새 source 둘의 `source.<이름>` 포함) | NFR4.441 |
| LC-22 | `u11-briefing/anomalies/TeamStatus.tsx` | anomalies | 머리 글자 span에 `id="atlas-team-status"`·`tabIndex={-1}` | BR446.3, SD-7 |

## 시험

| LC | 자리 | 내용 |
|---|---|---|
| LC-23 | `tests/u44-org-briefing/server/` | 경로 갈래(SD-1), 키·판, org-pack(층·보호·크기·가리기·접미사), 재료(합계 = 스페이스 합의 합, 스페이스 요약 = 같은 정시 팀 상황), 가명 두 세계, 원문 0건, 오래됨, 메모(PD-1 시험 넷), 동시 POST(같은 범위·다른 범위), 샘플 여덟 편, 되돌리기 고정 사본, 로그 키 목록, 토큰 최악. 첫 두 줄은 `installNoNetwork()` |
| LC-24 | `tests/u44-org-briefing/fixtures/org-world.ts` | PD-5 세계 빌더 |
| LC-25 | `tests/u44-org-briefing/web/` | 줄 상태 표(9 + dataChanged), 펼침·aria·h3, 조회 하나·타이머 하나, 팀 링크(대상 있음·없음·줄임 동작), 조회 실패, 5분 뒤 POST 0회, 자리 없음 |
| LC-26 | U33 perf 파일 | 조직 항목 셋(PD-5) |
| LC-27 | `tests/e2e/u44-org-briefing/org-briefing.spec.ts` | 첫 서버(읽기만): 줄 순서(리드 < 조직 줄 < 개수)·펼침·axe 두 테마(접힘·펼침)·팀 링크 초점. 둘째 서버: 꺼짐 → 팀 링크만, 켜짐 → 미리보기 → 결과 줄·axe. 첫 서버에서 [만들기]를 누르지 않는 이유는 인프라 설계 명세 3절(뒤 명세로 새는 상태, 변경 2026-11-19) |
| LC-28 | 기존 시험 기대값 이동 | functional-spec 8절 표 그대로(샘플 org 받음, 샘플 수 8, 닫힌 이름, 자리 순서 U39·U24·U12 레이아웃 시험, 계약 모양, `TeamStatus` 머리) |

PATH_TARGETS는 89 → 92다(LC-7a·LC-7·LC-20). `fact-drafts.ts`는 U33 시험이 스페이스·인텐트 묶음으로 모두 덮으므로 소유가 `u33-briefing-thread`다. `org-pack.ts`·`org-line-state.ts`의 소유는 `u44-org-briefing`이다. 코드 생성이 U33 단독 실행으로 `fact-drafts.ts` 95%를 확인한다.

검토(NOT-READY, Major 3·Minor 6, 2026-11-19)를 모두 반영했다. R-01은 LC-7a·PD-3 파일 방향에, R-02는 PD-3 라벨 가리기·SD-2에 반영했다. R-03·R-04는 PD-1, R-05는 LC-12a·SD-6, R-06은 PD-6 문구 내역에 반영했다. R-07은 PD-2·LC-11, R-08은 SD-7, R-09는 LC-17에 반영했다.

## 실패 영역

| 영역 | 넘어가지 않게 하는 것 |
|---|---|
| 조직 묶음 만들기 | 메모 약속을 지우고 다음 요청이 다시 시도. 화면은 줄 상태 unavailable |
| 특이점 판정 | 조직·스페이스 상황이 같은 메모 칸을 씀. 판정 실패는 지금 409·오류 경로 |
| 바깥 호출 | 지금 실패 다섯·막힘 넷 |
| 화면 | 조직 줄은 자기 지연 자리. 대시보드 나머지와 떨어져 있음 |
