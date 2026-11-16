# 성능 요구 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/functional-design/{functional-spec,rules}.md`(BR342·BR344~BR347), `inception/requirements-analysis/requirements.md`(NFR1, NFR8, NFR10), `inception/contract-design/contract-summary.md`(C50·C55), U33 perf 시험 `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`(NFR1.331 GET cold 1,000ms·warm 300ms, NFR1.332 캐시 적중 300ms, NFR1.334 150개 묶음 만들기 20ms, NFR1.336 인텐트 2,000개), 코드 지식 기반 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 팀 관행(시간 한도는 올리지 않음, CI 여유 ×2, 진입 묶음 몫은 CI 숫자로), 뒤 단위 몫 표(U36 +400, U42 +500, U43 +400, U44 +128, U45 0 — U34 몫은 없음, U41 코드 요약).

## 1. 시간

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.341 | U33의 브리핑 시간 한도는 그대로 지킨다. U34가 더하는 일(사람 결정 세기, 사람 문 읽기, 이름 글 정리·치환, 가명 번호, 오래됨, 되돌리기)이 모두 들어간 뒤에도 같은 한도다. GET /briefings(스페이스·인텐트)는 cold 1,000ms·warm 300ms다. 인텐트 2,000개 규모도 같고, 캐시 적중(GET done, POST 200 done)은 warm 300ms다. | U33 perf 시험(NFR1.331·1.332·1.336)이 U34 재료(사람 2,000명 세계)로 녹색이다. 중앙값으로 재고, CI 여유는 ×2다 |
| NFR1.342 | 순수 묶음 만들기(FactPackBuilder)의 한도는 둘이다. (1) U33의 150개 묶음은 사람 없이 20ms 그대로다(NFR1.334). (2) 사람 2,000명(아는 사람 글자 약 6,000개)과 이름 글 약 170개로 150개 스페이스 묶음을 만들어도 중앙값 40ms 이하다. 근거: warm GET 300ms 안에서 재료 모음·판단·응답 직렬화에 200ms 넘게 남긴다. 이 근거는 어림이다. 그래서 NFR 설계가 이름 찾기 방식을 고를 때 실측으로 40ms 안임을 보이고, 그 숫자를 근거로 남긴다. 안 되면 한도를 올리지 않고 방식을 바꾸거나 요청자에게 묻는다(검토 Minor). 새 perf 시험 파일은 `vitest.config.ts`의 perf `include`에 더하고 server 프로젝트에서는 뺀다(U32·U33 선례). | perf 시험 새 항목. 예열 뒤 여러 번 재서 중앙값을 쓰고, CI 여유는 ×2다 |
| NFR1.343 | 되돌리기(BR347)는 응답 하나에 1ms 수준이다. 문장 14개, 근거 줄 84개, 가명표 30줄이 기준이다. 캐시 적중 300ms(NFR1.332)에 들어간다. 따로 재는 항목은 두지 않는다. 캐시 적중 항목이 되돌리기를 포함해 재므로 그것으로 본다. | perf 시험의 캐시 적중 항목이 되돌리기를 포함해 녹색 |
| NFR1.344 | 사람 문 읽기는 U3 사람 캐시(스냅샷마다 한 번 만드는 `PeopleIndex`)를 쓰고, 새로 계산하지 않는다. 다시 읽기 뒤 첫 브리핑 요청이 색인을 만들면, 그 시간은 GET cold 1,000ms에 들어간다. | NFR1.341의 cold 항목(사람 2,000명 세계, 다시 읽기 직후) |

## 2. 묶음 크기

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR8.341 | 진입 묶음은 CI(Node 22·24) 숫자로 709,610B 이하다. U34는 뒤 단위 몫 표에 몫이 없고, 진입 변화의 기대값은 0B다. 웹은 공유 계약(`contracts/index.ts`)을 `import type`으로만 가져오고, `FACT_*` 상수를 쓰는 웹 파일이 없다(검토 Minor 확인). 판정선은 +60B다. 브리핑 청크 밖 코드(`BriefingCard`가 아닌 진입 코드)를 고치게 되면 그 까닭을 적는다. 기준은 코드 생성 첫 단계에서 Node 22·24로 잰다. | 고치기 전과 후 `npm run build` + check-bundle(Node 22·24, 참고 Node 26) |
| NFR8.342 | 지연 청크 `briefing`은 한도 16,384B 안이다(지금 8,129B). 안내 문구 한 쌍과 `pseudonymsKept` 분기가 더해진다(어림 +150B). | check-bundle의 briefing 경로 줄 |

## 3. 바깥 호출의 크기

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR10.341 | 사람 사실은 입력 토큰을 조금 늘린다. 스페이스 범위는 사실 최대 8개, 인텐트 범위는 참여자 수만큼이다. 사실 수 상한(스페이스 150, 인텐트 80)은 그대로이고, 상한에서 사람 사실이 먼저 빠진다(BR344.3). 그래서 묶음의 최대 크기가 U33보다 커지지 않는다. 입력 토큰 상한(U36)과 추정 비용(U35)의 계산은 바뀌지 않는다. | 순수 시험: 상한 근처 묶음의 사실 수 ≤ 150·80. 샘플 스페이스·인텐트의 사실 수 전/후를 코드 요약에 적는다 |
