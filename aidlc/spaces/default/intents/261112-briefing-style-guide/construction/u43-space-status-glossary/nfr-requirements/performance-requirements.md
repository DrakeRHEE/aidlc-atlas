# 성능 요구 — U43 u43-space-status-glossary

> 입력:
> - 이 단위 기능 설계 `functional-design/{functional-spec,rules}.md`(BR431~BR439, 검토 반영판)
> - `inception/requirements-analysis/requirements.md`(NFR1, NFR8)
> - `inception/contract-design/contract-summary.md`(C49·C55·C61·C62)
> - U32 성능 요구 NFR1.321(GET `/api/v1/anomalies` 2,000 인텐트 cold 1,000ms·warm 300ms)
> - U32 perf 시험 `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`
> - `scripts/check-bundle.mjs`(진입 한도 709,610B, `anomalies` 경로 16,384B)
> - U35 실측: 진입 705,019B(Node 22·24), `anomalies` 경로 3,420B
> - 뒤 단위 몫 표: U36 +400, U42 +500, **U43 +400**, U44 +128
> - 팀 관행: 시간 한도는 올리지 않음, CI 여유 ×2, 진입 몫은 CI 숫자로

## 1. 시간

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.431 | GET `/api/v1/anomalies/spaces`는 2,000 인텐트 규모에서 cold 1,000ms·warm 300ms 이하다. U32 NFR1.321과 같은 정의다. cold는 이 단위의 메모를 비운 뒤의 요청이고, warm은 같은 스냅샷의 다음 요청이다. 계산은 U32 조직 특이점 목록과 범위 색인을 다시 쓴다. 상태 수는 스냅샷마다 한 번 센다(BR432.1). | U32 perf 파일(`tests/u32-anomalies/server/perf/anomalies.perf.test.ts`)에 항목 하나를 더한다. 새 perf 파일은 없고 10개 그대로다. 그 파일의 세계 `anomalyWorld`(스페이스 200개, 진행 중 약 60%)를 쓴다. U23 세계는 스페이스 하나에 모두 완료라 쓰지 않는다(검토 Major 1). 예열 뒤 5회 중앙값, CI ×2 |
| NFR1.432 | 같은 스냅샷에서 `/anomalies`와 `/anomalies/spaces`를 **동시에** 불러도 특이점 판정은 한 번이다. 대시보드가 두 경로를 함께 부르기 때문이다(검토 Major 2). 그래서 두 가지를 요구한다. (1) 스냅샷 메모 칸은 진행 중인 계산의 약속(Promise)을 담아, 같은 스냅샷의 두 번째 요청이 그 약속을 기다린다. (2) 상태 수(진행 중·완료)는 걸러내기 전의 인텐트 목록 전체(`listed`)로 같은 메모 칸에서 센다. 지금 `inFlight`는 완료·보관을 이미 걸러 완료 수를 셀 수 없다. 이 칸에 스페이스별 수를 함께 싣는다. | 서비스 시험 셋. `Promise.all`로 두 경로를 cold에서 동시에 부르면 판정 1회, 인텐트 목록 읽기 1회다. 순차로 부르면 역시 1회다. 완료 수 = 디렉터리의 `complete` 수 |
| NFR1.433 | 대시보드 첫 표시 3초와 화면 이동 1초는 그대로다. 팀 상황 자리는 지연 청크와 자기 요청으로 따로 뜨고, 화면을 막지 않는다. 풀이 펼침은 처음 열 때만 청크를 불러온다. | 기존 perf·e2e 녹색, 자리 e2e(불러오는 중 → 카드) |

## 2. 묶음 크기

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR8.431 | **판정선은 하나다.** CI(Node 22·24) 진입이 기준 + 400B(U43 몫) 이하다. 기준은 코드 생성 첫 단계에서 잰 값이고, 지금은 705,019B라 판정선은 705,419B다. 도구 한도 709,610B는 절대 한도로 그대로다(검토 Major 3). **진입에 드는 것은 여섯이다.** (1) GlossaryPopover의 단추 부분. Popover·Button은 이미 진입에 있다. (2) 단추 접근 이름, 펼침 안의 '불러오는 중'·'풀이를 불러오지 못했습니다'·[다시 시도] 문구 ko·en. 청크를 못 받았을 때 보여야 하므로 진입에 있다. (3) `dashboard.team-status`의 SLOT_OWNERS 줄과 `Dashboard.tsx`의 자리 줄. (4) u11-briefing 문 파일(`boundary.tsx`)의 자리 감싸기와 `register.ts` 등록 줄. (5) HeroMetricCard·MetricCard의 `labelAddon` 속성. (6) 히어로·KPI·감사 가능성 자리의 단추 호출 줄. 용어집 표, 풀이 글자, 카드 부품, 카드 문구는 진입에 없다. 어림은 +300~450B다. 넘으면 (2)의 문구를 줄이고 (6)을 공용 감싸기로 모은다. 그래도 넘으면 묻는다. **변경(2026-11-17 코드 생성, 요청자 A):** 실측은 Node 22·24에서 705,737B(+718B)였다. 그래서 U43 몫을 +750B로 넓히고, 판정선을 705,769B로 한다. 코드는 그대로다. 도구 한도까지 남는 여유는 3,873B이고, 뒤 단위 몫(U36 +400, U42 +500, U44 +128)을 빼면 약 2,845B다. | 고치기 전과 후 `npm run build` + check-bundle(Node 22·24, 참고 Node 26), 판정선 숫자 대조 |
| NFR8.432 | 팀 상황 카드는 `src/web/u11-briefing/` 안이라 지연 청크 `anomalies`에 든다. 확인은 두 경로로 한다(검토 Major 4). (a) `anomalies` 경로: 한도 16,384B, 지금 3,420B, 어림 +1.5~2.5KB. (b) `briefing` 경로: `anomalies` 청크를 함께 세므로 늘어난다. 한도 16,384B, 지금 9,073B. (b)가 늘어난 뒤에도 U36 몫으로 4,096B 이상을 남겨야 한다. 남지 않으면 카드를 새 청크 `team-status`로 뗀다. 그때는 `vite.config.ts` 청크 그룹과 `check-bundle.mjs`의 상수·`CHART_CHUNKS` 줄을 더한다. | check-bundle의 anomalies·briefing 경로 줄, 남는 몫 숫자 |
| NFR8.433 | 용어집 표와 풀이 부분은 새 지연 청크 `glossary`다. 이 청크를 위해 `vite.config.ts` `codeSplitting.groups`에 그룹 하나를 더하고, `check-bundle.mjs`에 `GLOSSARY_CHUNK`·`GLOSSARY_LIMIT_BYTES`와 `CHART_CHUNKS` 줄을 더한다(검토 Major 4). 출발 한도는 4,096B다(`delta-chip`·`read-settings` 선례, 어림 1~1.5KB). 진입에는 표지(`atlas-glossary-v1`)가 0건이다(BR436.3). | check-bundle의 새 경로 줄, 진입 금지 문자열 검사, 청크 목록 시험 |

## 3. 사실 묶음

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR10.431 | `termId`는 사실 하나에 많아야 약 22글자를 더한다(`,"termId":"assurance"` 꼴). 사실 수 상한(스페이스 150·인텐트 80)은 그대로다. 그래서 150 × 22 ≈ 3,300글자, 약 1,100토큰이 는다. 입력 토큰 최악 어림은 U35 약 31,800에서 약 32,900이 되고, 상한 40,000 안이다. U35 최악 시험의 입력은 leverage·assurance 사실이 없어 termId를 거의 싣지 않는다(검토 Minor). 그래서 최악 시험에 termId가 걸리는 사실(비용·가치)을 상한까지 채운 묶음을 하나 더한다. | 최악 묶음 어림 시험(termId 실린 판 3 묶음)이 ≤ 40,000 |
