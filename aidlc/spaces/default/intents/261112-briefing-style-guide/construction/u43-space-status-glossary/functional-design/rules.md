# 업무 규칙 — U43 u43-space-status-glossary

> 입력:
> - `functional-design-questions.md`(Q1~Q3 모두 A), `entities.md`
> - `inception/units-generation/unit-of-work.md`(U43)
> - `inception/user-stories/stories.md`: US10.1 AC10.1.1~AC10.1.4, US11.1 AC11.1.1~AC11.1.3, US11.2 AC11.2.1~AC11.2.2
> - `inception/requirements-analysis/requirements.md`: FR10.1, FR11.1, FR11.2
> - `inception/contract-design/contract-summary.md`: C49, C50, C55, C59, C61, C62
> - 지금 코드
>   - `src/server/u11-briefing/anomalies/{detect,scope,service,routes}.ts`
>   - `src/server/u11-briefing/briefing/{fact-pack,service}.ts`
>   - `src/web/u3-hierarchy-people/{Dashboard.tsx,slots.tsx}`
>   - `src/web/u11-briefing/{register.ts,boundary.tsx}`
>   - `src/web/u8-reports-analytics/{messages.ts,HeroSlot.tsx}`
>   - `src/web/u10-value-insights/messages.ts`
>   - `src/web/app-shell/visual/`
>
> 팀 상황 카드는 대시보드 맨 아래에 둔다(계약 C59, 등록은 U43). 카드의 수는 기존 서버 값과 특이점 규칙에서만 온다. 새 계산은 "막힘"을 고르는 일뿐이다.

```yaml
rules:
  # BR431 — 막힘 (US10.1, Q1 A)
  - id: BR431.1
    statement: 막힘 인텐트는 진행 중 인텐트 가운데 승인 대기나 단계 머묾 특이점이 medium 이상인 것이다.
    category: calculation
    applies_to: AnomalyDetector(팀 상황 수)
    trigger: GET /api/v1/anomalies/spaces마다
    logic: "상태 묶음이 in-progress인 인텐트 가운데 하나라도 아래 특이점이 있으면 막힘이다. 종류는 `decision-pending` 또는 `stage-dwell`, 심각도는 medium 또는 high, 대상은 그 인텐트이거나 그 인텐트의 단계다. 특이점 목록(U32)과 같은 계산 결과를 쓴다. 임계값을 새로 두지 않는다. 승인 대기 24시간, 단계 머묾 3일이 medium의 시작이다(`ANOMALY_RULES`). 한 인텐트는 특이점이 여럿이어도 한 번 센다. 스페이스 대상 `decision-pending`(deferred-backlog의 '결정 필요' 행)은 인텐트가 아니라서 세지 않는다. `human-wait`는 끝난 단계의 대기라서 뺀다."
    violation: "순수 시험: 둘 다 있는 인텐트 → 1, low만 → 0, 완료 인텐트의 특이점 → 0, 스페이스 대상 행 → 0, 다른 종류(high 비용 급증) → 0. blocked ≤ inProgress"
    source: AC10.1.1, FR10.1, Q1 A

  # BR432 — 진행 중·완료 수 (US10.1)
  - id: BR432.1
    statement: 진행 중·완료 수는 기존 상태 묶음으로 센다.
    category: calculation
    applies_to: AnomalyDetector
    trigger: 요청마다
    logic: "디렉터리의 인텐트 목록(지금 특이점 서비스가 이미 읽는 `listIntents`)에서 스페이스마다 센다. 진행 중은 `toStatusGroup`이 `in-progress`인 것이고, 완료는 `complete`인 것이다. `archived`·`other`는 두 수 어디에도 넣지 않는다. 그래서 수는 팀 상세 화면의 상태 필터와 같다(AC10.1.1 '기존 서버 값과 같다'). 계산은 스냅샷마다 한 번 하고, 특이점 서비스의 메모(스냅샷 id 열쇠, `MEMO_SLOTS`)에 함께 둔다. 같은 스냅샷의 따뜻한 요청은 다시 세지 않는다(검토 Minor)."
    violation: "서비스 시험: 데모 스냅샷의 스페이스마다 수를 팀 상세 목록 API의 `status` 필터 합계와 대조한다(팀 상세에는 스페이스별 수를 주는 서버 값이 없음). 같은 스냅샷 두 번째 요청에 세기 0회"
    source: AC10.1.1

  # BR433 — 가장 심각한 특이점 (US10.1)
  - id: BR433.1
    statement: 카드의 특이점은 그 스페이스 특이점 목록의 첫째다.
    category: calculation
    applies_to: AnomalyDetector
    trigger: 요청마다
    logic: "스페이스 범위 특이점 목록(U32 `scope.ts`의 스페이스 버킷)의 첫 줄이다. 순서는 U32 `compareAnomalies` 그대로다. 심각도(high → medium → low) → 종류 순서(`ANOMALY_KINDS`) → 대상 키 → 특이점 id. 그래서 동점이어도 늘 같은 하나가 나온다(AC10.1.4). 목록이 비면 null이다. 스페이스 대상 '결정 필요' 행도 목록에 있으면 고를 수 있다. 특이점 서비스는 완료·보관 인텐트만 거르고 `other` 상태 인텐트의 특이점은 남긴다. 그래서 막힘이 0이어도 첫 특이점은 `other` 인텐트의 것일 수 있다. 이것은 팀 상세의 특이점 목록과 같게 하려고 그대로 둔다(검토 Minor)."
    violation: 순수 시험(심각도 같고 종류만 다름, 종류도 같고 대상 키만 다름, 입력 순서를 섞어도 같은 결과)
    source: AC10.1.4

  # BR434 — 카드 순서 (Q3 A)
  - id: BR434.1
    statement: 카드는 모든 스페이스를 급한 순으로 보인다.
    category: policy
    applies_to: AnomalyDetector(응답 순서), SpaceStatusCards
    trigger: 요청마다
    logic: "모든 스페이스가 들어간다(특이점·인텐트가 없어도). 순서는 넷이다. (1) `top` 심각도: high → medium → low → 없음. (2) 막힘 수 많은 순. (3) 스페이스 이름(`label`)의 코드 단위 비교(`<`). 기존 `compareAnomalies`의 키 비교와 같은 방식이다(검토 Minor). (4) `spaceKey`. 개수 상한은 없다. 화면은 응답 순서 그대로 그리고, 좁으면 줄을 바꿔 감싼다."
    violation: 서비스 시험(순서 넷, 빈 스페이스 포함), 화면 시험(응답 순서 그대로)
    source: Q3 A, US10.1

  # BR435 — 카드 화면 (US10.1)
  - id: BR435.1
    statement: 카드는 스페이스 이름, 수 셋, 가장 심각한 특이점 한 줄을 보이고, 누르면 팀 상세로 간다.
    category: policy
    applies_to: SpaceStatusCards(`dashboard.team-status` 자리)
    trigger: 대시보드를 그릴 때
    logic: |
      - 대시보드 맨 아래에 h2 '팀 상황' 컨테이너 하나를 둔다. 스페이스마다 카드 한 장이다.
      - 카드 머리는 스페이스 이름 링크(h3)이고 `/spaces/{encodeURIComponent(spaceKey)}`로 간다. 그 화면이 그 스페이스의 특이점 목록과 브리핑을 보인다(U32·U33 자리).
      - `spaceKey`에는 `/`가 들어가므로 인코딩한다. u11 화면은 u3의 `spaceHref`를 가져올 수 없다(ESLint `u11ScreenBoundary`). 그래서 카드가 같은 식으로 직접 만든다(검토 Minor).
      - 수 셋: '진행 중 N · 완료 N · 막힘 N'. 숫자는 글자로 쓰고, 색만으로 뜻을 전하지 않는다.
      - 특이점 한 줄: 엷은 심각도 배지(U38 무게 규칙) + 종류 이름(U32 문구) + 대상 이름. 특이점의 자세한 곳(`detailPath`)으로 가는 링크는 두지 않는다. 카드 머리 링크 하나로 간다.
      - 대시보드 자리 순서는 U39가 맞춘다. U43은 자리를 채우기만 한다.
    violation: 화면 시험(이름 링크 href, 수 셋 글자, 배지·종류·대상), e2e(카드 링크 → 팀 상세)
    source: AC10.1.1, AC10.1.2
  - id: BR435.2
    statement: 특이점이 없는 스페이스는 긍정적인 빈 문구를 보인다.
    category: policy
    applies_to: SpaceStatusCards
    trigger: top이 null일 때
    logic: "특이점 줄 자리에 '눈에 띄는 특이점이 없습니다'(en 'No anomalies stand out') 한 줄을 보인다. 경고 색이나 아이콘은 쓰지 않는다. 스페이스가 하나도 없으면 컨테이너를 그리지 않는다(대시보드의 기존 빈 상태가 맡음)."
    violation: 화면 시험(top null → 문구, 스페이스 0 → 컨테이너 없음)
    source: AC10.1.3
  - id: BR435.3
    statement: 오래된 데이터의 카드는 한 줄로 알린다.
    category: policy
    applies_to: AnomalyDetector, SpaceStatusCards
    trigger: 그 스페이스의 출처가 오래됐을 때
    logic: "`stale`은 그 스페이스에 속한 프로젝트 출처 가운데 하나라도 마지막 정상 읽기가 지금 스냅샷보다 앞서면 참이다. 판정은 U32 `staleAsOfByProject`와 같다. 참이면 카드 맨 아래에 small 한 줄 '마지막으로 읽은 데이터 기준'을 보인다. 수는 그대로 마지막 정상 값이다(U31 규칙)."
    violation: 서비스 시험(출처 하나 실패 → 그 스페이스만 stale), 화면 시험
    source: C49, NFR6
  - id: BR435.4
    statement: 불러오는 중·실패는 기존 자리 규칙을 따른다.
    category: policy
    applies_to: SpaceStatusCards
    trigger: 요청 중이거나 실패할 때
    logic: "U30 `LazyPlace`와 `useResource` 규칙 그대로다. 불러오는 중에는 한 줄, 실패하면 한 줄과 [다시 시도]다. 대시보드의 나머지는 그대로다. 샘플 모드는 데모 스냅샷으로 같은 규칙을 따른다."
    violation: 화면 시험(불러오는 중, 실패 → 다시 시도)
    source: NFR6, C58

  # BR436 — 용어집 (US11.1, Q2 A)
  - id: BR436.1
    statement: 용어집은 지표 여섯의 한 줄 풀이를 ko·en으로 한 곳에 둔다.
    category: policy
    applies_to: Glossary(`src/shared/glossary/`)
    trigger: 코드에 고정
    logic: |
      | termId | 화면 이름 | ko 풀이 | en 풀이 |
      |---|---|---|---|
      | human-turn | 사람 차례 | 전체 경과 시간 가운데 사람의 승인·답을 기다린 시간의 몫입니다. | The share of the elapsed time spent waiting for a person to approve or answer. |
      | trace-rate | 사람 결정 추적률 | 사람 결정 가운데 누가 정했는지 기록에 남은 결정의 비율입니다. | The share of human decisions whose decider is on record. |
      | automation-rate | 자동화율 | 단계 승인 가운데 사람 없이 자동으로 넘어간 승인의 비율입니다. | The share of stage approvals that went ahead without a person. |
      | cost | 비용 (추정) | Claude Code 사용 기록으로 어림한 비용이며, 실제 청구와 다를 수 있습니다. | Estimated from Claude Code usage records; it can differ from the actual bill. |
      | leverage | 지렛대 (사람 N시간 → M시간 분량 · ×K) | 사람이 쓴 시간에 비해 전체 몇 시간 분량의 일이 진행됐는지와 그 배수입니다. | How many hours of work went ahead for the hours a person spent, and the multiple. |
      | assurance | 감사 가능성 | 결정 추적·실명 승인·지적 처리·요구 연결이 기록으로 확인되는 정도입니다. | How far decision traces, named approvals, finding dispositions and requirement links are on record. |
      풀이는 지금 화면의 뜻 문구와 맞춘다(`u8.hero.meaning.*`·`u8.hero.secondary.*`, U10 감사 가능성 키). 값의 계산은 바꾸지 않는다.
    violation: 순수 시험(여섯 id 유일, ko·en 비지 않음, ko ≤ 80자·en ≤ 120자, 한 줄)
    source: AC11.1.1, AC11.1.2, Q2 A
  - id: BR436.2
    statement: 같은 용어는 모든 화면에서 같은 풀이다.
    category: constraint
    applies_to: GlossaryPopover, 브리핑 근거 펼침
    trigger: 풀이를 그릴 때
    logic: "풀이 글자는 용어집 표에서만 온다. 화면 문구 파일에 풀이를 따로 두지 않는다. 그래서 대시보드 히어로, 인텐트 상세 KPI, 가치 화면, 브리핑 근거의 같은 termId는 같은 글자다."
    violation: 화면 시험(두 화면의 같은 termId → 같은 글자), 문구 파일 훑기 시험(풀이 글자 중복 0건)
    source: AC11.1.2, AC11.2.1
  - id: BR436.3
    statement: 용어집 표는 지연 청크에서만 불러온다.
    category: constraint
    applies_to: Glossary, GlossaryPopover, check-bundle
    trigger: 빌드할 때
    logic: "웹에서 용어집 표를 가져오는 곳은 GlossaryPopover의 지연 부분 하나다. 표지 글자(`atlas-glossary-v1`)는 따로 된 상수가 아니라 **표 객체 안의 값**으로 둔다(예: `GLOSSARY = { marker: 'atlas-glossary-v1', terms: [...] }`). 그래야 묶음에서 빠지지 않고 표와 함께 다닌다. 따로 된 상수는 쓰이지 않으면 빌드에서 빠져, 진입 검사가 늘 통과하게 된다(검토 Minor). 이 표지를 진입 금지 문자열(`ENTRY_FORBIDDEN_TEXTS`)에 더한다. 그래서 진입에 표가 들어오면 check-bundle이 실패한다(unit-of-work R-01 결정). 서버(사실 묶음)는 표를 그대로 가져온다."
    violation: check-bundle 시험(진입에 표지 0건), ESLint 또는 가져오기 시험(웹에서 표를 가져오는 파일이 하나)
    source: C62, unit-of-work U43 메모

  # BR437 — 풀이 펼침 (US11.1)
  - id: BR437.1
    statement: 풀이는 지표 이름 옆의 작은 펼침 단추로 연다.
    category: policy
    applies_to: GlossaryPopover(visual-kit, C61)
    trigger: 펼침을 열 때
    logic: |
      - 이름 바로 뒤에 아이콘 단추 하나를 둔다. Cloudscape Popover `triggerType="custom"`에 `Button variant="inline-icon" iconName="status-info"`를 넣는다(U25 `DeltaChip` 선례). Popover는 이미 진입에 있다(검토 Minor).
      - 접근 이름은 '{이름} 풀이'('{name}: what it means')다. `{이름}`은 부르는 쪽이 넘기는 보이는 이름 글자(`name` 속성)다. 히어로는 라벨 문구, KPI는 칸 라벨, 근거 줄은 출처 이름이다.
      - 누르면 펼침 안에 한 줄 풀이를 보인다. 풀이는 처음 열 때 지연 청크에서 불러온다. 불러오는 중에는 '불러오는 중'이고, 실패하면 '풀이를 불러오지 못했습니다'와 [다시 시도]다.
      - 키보드로 열고 Esc로 닫는다. 닫으면 단추로 초점이 돌아온다(Cloudscape 기본).
      - 단추와 접근 이름 문구만 진입에 둔다. 풀이 글자는 진입에 없다.
    violation: 화면 시험(단추 이름, 열면 풀이, 불러오기 실패), e2e(키보드 열기·닫기, axe 두 테마)
    source: AC11.1.1, NFR3
  - id: BR437.2
    statement: 펼침은 여섯 용어의 화면 이름 옆에 단다.
    category: policy
    applies_to: 대시보드 히어로(web-u8), 인텐트 상세 KPI(web-u10/u4), 가치 화면(web-u10), 브리핑 근거(u11-briefing)
    trigger: 그 이름을 그릴 때
    logic: |
      | termId | 붙는 곳 |
      |---|---|
      | human-turn, trace-rate, automation-rate, cost | 대시보드 히어로 카드 네 장의 라벨 |
      | leverage | 인텐트 상세 KPI 줄의 지렛대 칸 라벨('지렛대'). 칸의 값이 '사람 N → M 분량 · ×K' 꼴이다 |
      | assurance | 가치 화면 감사 가능성 카드 제목 |
      | (그 사실의 termId) | 브리핑 문장 근거 펼침의 근거 줄, 출처 이름 옆(BR438.3) |
      - **대시보드 히어로의 지렛대 줄에는 단추를 두지 않는다(검토 Major).** 그 줄은 사람 차례 카드의 보조 줄이다(`HeroSlot.tsx` `leverageLine`). 보이는 글자가 `aria-hidden`이고, 줄이 한 줄 말줄임으로 잘린다. 그래서 단추가 보조기기에서 숨고 잘린다. 지렛대 풀이는 이름이 라벨로 나오는 인텐트 상세 KPI 칸에 둔다. AC11.1.1의 예 '사람 N시간 → M시간 분량 · ×K'는 그 칸의 값 꼴이다.
      - 히어로 카드는 라벨 줄 안에 단추를 둔다. 풀이는 펼침 안에만 있어 숫자 밖 글자 두 줄 제한(SG-17)을 넘지 않는다(AC11.1.3). 그래서 HeroMetricCard·MetricCard에 라벨 옆 자리(선택 속성 `labelAddon`)를 더한다(visual-kit, C61).
      - 단추는 카드가 `aria-labelledby`로 가리키는 라벨 스팬(`labelId`) **밖**, 바로 뒤에 둔다. 그래서 카드의 접근 이름에 단추 글자가 섞이지 않는다. 히어로의 불러오는 중·실패 틀에는 단추를 두지 않는다.
      - 시험 선택자와 기존 라벨 글자는 그대로다.
    violation: 화면 시험(자리마다 단추와 termId), 히어로 높이 시험 그대로(U38 고정 틀)
    source: AC11.1.1, AC11.1.3, Q2 A

  # BR438 — 사실 묶음의 용어 id (US11.2)
  - id: BR438.1
    statement: 사실의 출처가 용어에 걸리면 사실에 termId를 싣는다.
    category: calculation
    applies_to: FactPackBuilder
    trigger: 사실 묶음을 만들 때
    logic: |
      | 사실 출처(`source`) | termId |
      |---|---|
      | `u5.ledger.intentCents`, `u5.ledger.spaceTotalCents` | cost |
      | `u10.value.leverage`, `u10.value.humanHours`, `u10.value.totalHours` | leverage |
      | `u10.value.assurancePct` | assurance |
      - 그 밖의 출처에는 싣지 않는다. human-turn·trace-rate·automation-rate는 지금 사실 묶음에 뜻이 같은 사실이 없다.
      - `u4.aggregate.waitHours`는 사람을 기다린 **시간**이다. human-turn은 그 시간의 **몫**(비율) 풀이라 단위가 어긋난다. 그래서 잇지 않는다(검토 Minor).
      - termId가 사실에 더해지므로 해시가 바뀐다. 해시는 사실의 모든 필드를 `stableJson`으로 묶은 값이다. 그래서 `FACT_PACK_SCHEMA_VERSION`을 2에서 3으로 올린다.
      - 옛 판 캐시 항목은 키가 달라 적중하지 않는다(U34 선례). 대가로 캐시된 브리핑은 범위마다 한 번씩 다시 만들어진다. 실제 모드는 U36 전까지 꺼져 있어 지금 비용은 없다.
      - U34의 사실 묶음 JSON 훑기 시험(BR341.1 자리·형식 표)에 `termId` 자리를 더한다. 값은 용어집 id 여섯 가운데 하나뿐이다.
      - 모델 지시문은 바꾸지 않는다. termId는 모델에게도 그냥 값이다.
    violation: 순수 시험(출처마다 termId, 걸리지 않는 출처 → 필드 없음, 판 3)
    source: AC11.2.1, FR11.2
  - id: BR438.2
    statement: 용어집에 없는 termId는 오류 없이 빠진다.
    category: validation
    applies_to: FactPackBuilder
    trigger: 사실 묶음을 만들 때
    logic: "대응 표의 termId가 용어집에 없으면 그 사실의 termId만 빼고 묶음을 만든다. 오류는 내지 않는다. 대응 표의 모든 termId가 용어집에 있는지는 시험이 본다. 그래서 표가 어긋나면 시험이 실패해 드러난다(AC11.2.2)."
    violation: 순수 시험(용어집을 바꿔 넣은 판에서 없는 id → 필드 없음, 오류 없음), 대응 표 ⊂ 용어집 시험
    source: AC11.2.2
  - id: BR438.3
    statement: 브리핑 근거 줄은 같은 대응 표로 termId를 얻어 풀이를 보인다.
    category: policy
    applies_to: BriefingService(응답), BriefingCard(근거 펼침)
    trigger: 화면 응답을 만들 때
    logic: "근거 줄(C50 `BriefingEvidence`)의 `source`로 BR438.1 표를 찾아 `termId`를 응답에 싣는다. 싣는 자리는 서비스가 캐시 항목을 화면 응답으로 바꾸는 곳이다. 캐시 항목에는 저장하지 않는다. 그래서 캐시 항목 판은 그대로 2이고, 코덱의 엄격한 근거 필드 목록도 그대로다. 근거 줄의 `label`은 지표 이름이 아니라 대상 이름이다. 그래서 GlossaryPopover는 근거 줄의 **출처 이름**(`source.*` 문구) 옆에 둔다(검토 Minor). 같은 termId는 화면 다른 곳과 같은 풀이다(BR436.2)."
    violation: 서비스 시험(근거 줄 termId), 화면 시험(근거 펼침의 단추와 풀이)
    source: AC11.2.1

  # BR439 — 경로와 자리 (C49, C59)
  - id: BR439.1
    statement: 팀 상황은 GET /api/v1/anomalies/spaces 하나로 받는다.
    category: policy
    applies_to: AnomalyDetector 라우트, web 자리
    trigger: 대시보드를 열 때
    logic: "응답은 C49 모양이다. `{ data: { items: SpaceStatus[] } }`이고, 순서는 BR434.1이다. 기존 `/anomalies` 라우트와 같은 규칙을 따른다. 안정 스냅샷 헬퍼(C58), `cache-control: no-store`, 샘플·실제 모드 모두 지원한다. 화면 자리 `dashboard.team-status`(문맥 {})를 SLOT_OWNERS에 더하고, u11-briefing이 등록한다(C59). 자리 주인(web-u3)은 등록 단위를 가져오지 않는다(ADR-007)."
    violation: 라우트 시험(모양·순서·no-store), 자리 시험(SLOT_OWNERS 줄, 등록)
    source: C49, C59
```

## 요약

| 묶음 | 규칙 | 스토리·답 |
|---|---|---|
| 막힘 | BR431.1 | US10.1(AC10.1.1), Q1 A |
| 진행 중·완료 | BR432.1 | US10.1(AC10.1.1) |
| 가장 심각한 특이점 | BR433.1 | US10.1(AC10.1.4) |
| 카드 순서 | BR434.1 | Q3 A |
| 카드 화면 | BR435.1~435.4 | US10.1(AC10.1.1~AC10.1.3) |
| 용어집 | BR436.1~436.3 | US11.1(AC11.1.1·AC11.1.2), Q2 A |
| 풀이 펼침 | BR437.1~437.2 | US11.1(AC11.1.1·AC11.1.3) |
| 사실 묶음 용어 id | BR438.1~438.3 | US11.2(AC11.2.1·AC11.2.2) |
| 경로·자리 | BR439.1 | C49, C59 |
