# 화면 부품 — U33 u33-briefing-thread

> 입력: `functional-spec.md`(7절 화면 상태), `rules.md`(BR339.1~339.3, BR333.3, BR334.2·334.3), `inception/contract-design/contract-summary.md`(C50·C52), 지금 코드(`src/web/u11-briefing/{register.ts,boundary.tsx,AnomalySlot.tsx,use-anomalies.ts}`, `app-shell/LazyPlace.tsx`, U38 배지·TintedBadge, U46 빈 상태). 카드의 세부 규격(높이·간격·문구 다듬기)은 U36이 정한다. U33은 기본 카드다.

## 1. 부품

| 부품 | 위치 | 책임 |
|---|---|---|
| `BriefingSlot` | `src/web/u11-briefing/`(지연 청크) | GET으로 상태를 읽고, off면 `AnomalySlot`, 아니면 `BriefingCard`. generating이면 1초마다 다시 읽음 |
| `BriefingCard` | 같은 곳 | 머리(제목, "AI 생성" 배지와 설명 Popover, 생성 시각·모델), 판정 배지, 요약, 안건, 특이점 설명, 다음 결정, 버린 수 줄, [만들기]·[다시 만들기]·[다시 시도] |
| `BriefingSentence` | 같은 곳 | 문장 글자 + [근거] 펼침(사실 이름·값·단위·출처) |
| `use-briefing.ts` | 같은 곳 | GET(useResource, U30)와 POST(`apiPost`, Origin은 브라우저가 붙임) |
| `boundary.tsx` | 진입(지금 파일) | 두 자리(`SpaceBriefingPlace`·`IntentBriefingPlace`)가 `AnomalySlot` 대신 `BriefingSlot`을 지연 로드 |

- 대시보드 리드 영역의 특이점 개수 자리(`DashboardAnomaliesPlace`)는 그대로다.
- Cloudscape 부품(Container, Header, Button, Box, Popover, ExpandableSection 또는 Button inline-link + 펼침, StatusIndicator/Spinner)과 U38 배지만 쓴다. 새 색·간격 값은 없다.
- 글자는 모두 React 글자 자식이다(모델에서 온 글자 포함, FR6.7).

## 2. 상태와 데이터

- 요청 키는 (범위, lang)이다. lang은 화면 언어다.
- [만들기]는 지금 응답의 `packHash`를 POST에 싣는다. 409 pack-changed면 상태를 다시 읽고 한 줄 안내("데이터가 바뀌어 다시 불러왔습니다")를 보인다.
- generating 동안 1초 간격 GET. done·failed·ready·off가 되면 멈춘다. 다른 화면으로 가면 멈춘다.
- 진행 중에도 화면의 다른 부분과 다른 자리는 그대로 쓸 수 있다(그 자리 안의 진행 표시만).

## 3. 상호작용

| 동작 | 결과 |
|---|---|
| [만들기] | POST. 202면 generating(진행 표시), 200 done이면 카드 |
| [근거] | 그 문장의 근거 목록을 펼치고 접는다. 키보드 Enter·Space, `aria-expanded` |
| "AI 생성" 배지 | Popover로 보장 범위 설명(BR333.3) |
| [다시 시도](failed) | 같은 키 POST |
| [다시 만들기](allDropped) | POST regenerate true |

## 4. 접근성

- 판정은 배지 글자로 전한다(색만으로 전하지 않음). 판정 배지 무게는 U38 규칙(엷음)을 따른다. 모두 버려진 브리핑(allDropped)에서는 판정 배지를 숨긴다(BR334.3).
- 생성 정보 줄의 모델 표기는 응답의 model 그대로다. e2e의 가짜는 "fake"로 보인다(BR337.2).
- 진행 표시는 이름이 있다("브리핑을 만드는 중"). 1초마다 바뀌는 값은 없다.
- [근거] 단추는 문장마다 이름이 다르게 들리도록 `aria-label`에 문장 순서를 넣는다("안건 2의 근거").
- e2e는 샘플 모드 + 시험 전용 설정으로 카드를 띄워 axe(라이트·다크)를 돈다.

## 5. 문구 (ko / en)

| 자리 | ko | en |
|---|---|---|
| 카드 제목 | 상황 브리핑 | Situation briefing |
| 만들기 | 브리핑 만들기 | Create briefing |
| 진행 | 브리핑을 만드는 중입니다 | Creating the briefing |
| AI 생성 배지 | AI 생성 | AI generated |
| 배지 설명 | 문장마다 근거 사실이 붙고, 근거가 없거나 숫자가 맞지 않는 문장은 버렸습니다. 늘었는지 줄었는지, 어느 대상인지, 상태 판정은 확인하지 않으니 [근거]로 직접 확인하세요. | Each sentence cites facts, and sentences without evidence or with numbers that do not match were removed. Direction (up or down), which target a sentence means and the status verdict are not checked, so confirm them with [Evidence]. |
| 판정 넷 | 순조 · 주의 · 위험 · 판단 어려움 | On track · Watch · At risk · Unclear |
| 항목 제목 | 한 줄 요약 · 주요 안건 · 특이점 설명 · 다음 결정 | Summary · Key items · Anomalies · Next decisions |
| 요약 빈 자리 | 요약 문장이 근거와 맞지 않아 버렸습니다 | The summary did not match its evidence and was removed |
| 버린 수 | 근거와 맞지 않는 문장 {n}개를 버렸습니다 | {n} sentences that did not match their evidence were removed |
| 모두 버림 | 만들지 못함 — 버린 문장 {n}개 | Could not create — {n} sentences removed |
| 다시 만들기 | 다시 만들기 | Create again |
| 데이터 바뀜 | 데이터가 바뀌었습니다. 새 데이터로 다시 만들 수 있습니다 | The data has changed. You can create a new briefing |
| 근거 | 근거 | Evidence |
| 생성 정보 | {시각} · {모델} | {time} · {model} |
| 실패 다섯 | 모델이 답을 거부했습니다 · 시간이 초과되었습니다 · 자격 증명을 확인하세요 · 답의 형식이 맞지 않았습니다 · 서비스 오류가 났습니다 | The model refused · The request timed out · Check the credentials · The answer had the wrong shape · The service failed |
| 다시 시도 | 다시 시도 | Try again |
| 다시 불러옴 | 데이터가 바뀌어 다시 불러왔습니다 | The data changed and was reloaded |
