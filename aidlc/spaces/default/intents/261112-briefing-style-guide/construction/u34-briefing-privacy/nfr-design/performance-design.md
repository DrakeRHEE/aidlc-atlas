# 성능 설계 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/nfr-requirements/{performance,scalability}-requirements.md`(NFR1.341~1.347, NFR8.341·8.342, NFR10.341), `construction/u34-briefing-privacy/functional-design/functional-spec.md`(3절 흐름), `inception/contract-design/contract-summary.md`(C55), `security-design.md` 3절(이름 찾기 색인), `logical-components.md`, U33 perf 시험 `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`, `vitest.config.ts`(perf 프로젝트), `scripts/check-bundle.mjs`.

## 1. 시간 예산 (warm GET 300ms 안)

| 걸음 | 하는 일 | 예산(중앙값, 로컬) | 근거 |
|---|---|---|---|
| 재료 모음 | U33 문들 + 사람 결정 세기 + 사람 문(U3 캐시 적중) + 오래됨 | U33 그대로 + 10ms | 사람 결정 세기는 이미 읽는 타임라인을 한 번 더 훑는다. 사람 문은 스냅샷별 캐시를 읽는다 |
| 이름 찾기 색인 | 아는 사람 글자 약 6,000개로 바탕 색인, 범위 lane 이름으로 범위 색인 | 바탕은 (스냅샷, 매핑 판)마다 1회 약 5ms, 범위는 묶음마다 1ms 아래 | 두 글자 열쇠 Map(security-design.md 3절) |
| 묶음 만들기 | 이름 글 약 170개 정리·치환, 번호, 정렬, 해시 | ≤ 40ms(NFR1.342 (2)) | 실측으로 확정한다(코드 생성) |
| 판단·되돌리기·직렬화 | U33 `decide` + `reverseText` | U33 그대로 + 1ms | 문장 14개, 근거 84줄 |

- 사람 없는 150개 묶음은 U33 그대로 20ms다(NFR1.334). 사람 사실 반복과 `people` 다이제스트는 사람이 없으면 거의 비용이 없다.
- 캐시 적중(GET done, POST 200 done) 300ms(NFR1.332)는 되돌리기를 포함해 잰다. 가명표 조회는 Map 한 번이다.

## 2. 메모와 다시 쓰기

| 메모 | 열쇠 | 수명 | 근거 |
|---|---|---|---|
| 바탕 이름 찾기 색인(U3 사람·Git 작성자) | 사람 문 답의 `(snapshotId, mappingVersion)` | 마지막 하나 | 다시 읽기(5분)나 매핑 고침마다 한 번만 새로 만든다(검토 R-01) |
| 범위 이름 찾기 색인(lane 이름) | 없음 | 묶음마다 만듦 | 범위의 사람 수만큼이라 작다 |
| 가명표 | `packHash` | LRU 400 | BR345.2 |
| U3 사람 색인 | U3 캐시(스냅샷 + 매핑 판) | U3 그대로 | 새로 계산하지 않음(NFR1.344) |

U33의 "생성 중에는 묶음을 다시 만들지 않음"(`packBuilds` 시험)은 그대로다.

## 3. perf 시험 (NFR1.341·1.342)

- 새 파일 `tests/u34-briefing-privacy/server/perf/privacy.perf.test.ts`. `vitest.config.ts` perf 프로젝트 `include`에 더하고, server 프로젝트의 `exclude`에 더한다(U32·U33 선례). perf 파일 수는 9 → 10이다.
- 항목은 셋이다.
  1. 사람 많은 세계 틀(`fixtures/people-world.ts`, U33 perf 세계 + 지어낸 사람 2,000명·이벤트)로 GET 스페이스·인텐트를 잰다. cold 1,000ms·warm 300ms다(NFR1.341).
  2. 같은 세계에서 순수 묶음 만들기를 잰다. 150개 스페이스 묶음, 이름 글 약 170개, ≤ 40ms(NFR1.342 (2))다.
  3. 캐시 적중을 되돌리기 포함으로 재서 300ms다(NFR1.343).
- 재는 법은 U33과 같다. 예열한 뒤 여러 번 재서 중앙값을 쓰고, CI 여유는 ×2(`FACTOR`)다. 재는 구간에서 실제 입출력을 뺀다.
- U33 perf 시험(사람 없는 세계)도 그대로 녹색이어야 한다. 사람 문이 필요한 세계 틀이 바뀌면, U33 틀에는 빈 사람 문을 더한다(단언 수 그대로).

## 4. 묶음 크기 (NFR8.341·8.342)

- **진입:** 기대 0B, 판정선 +60B다(Node 22·24). 웹이 계약을 `import type`으로만 가져오므로 `FACT_SUBJECT_KINDS` 변경은 진입에 들어가지 않는다. 안내 줄 코드는 `BriefingCard`(지연 청크 `briefing`) 안이다.
- **청크 `briefing`:** 지금 8,129B, 한도 16,384B다. 안내 한 줄 분기와 문구 한 쌍으로 어림 +150B다.
- 재는 때: 코드 생성 첫 단계(기준)와 마지막 단계(후)다. `npm run build`를 하고 check-bundle을 Node 22·24로 돌린다. Node 26은 참고만 한다.

## 5. 바깥 호출 크기 (NFR10.341)

사실 수 상한(스페이스 150, 인텐트 80)은 그대로이고, 사람 사실이 상한에서 먼저 빠진다. 그래서 묶음 최대 크기는 U33과 같다. 코드 요약에는 데모 스페이스 둘과 인텐트 둘의 사실 수 전/후, 가명 수를 적는다.
