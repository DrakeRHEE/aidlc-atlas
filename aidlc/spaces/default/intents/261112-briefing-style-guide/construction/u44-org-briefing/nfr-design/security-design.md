# 보안 설계 — U44 u44-org-briefing

> 입력: 이 단위 NFR 요구 `security-requirements.md`(NFR2.441~2.449, NFR3.441·3.442, NFR4.441, NFR5.441, NFR9.441·9.442, NFR11.441), 기능 설계 BR441~BR449, 지금 코드(routes.ts `scopeFrom`, service.ts `placeOf`·`keyOf`, privacy.ts, cache-codec.ts, use-briefing.ts, TeamStatus.tsx)

## SD-1. 조직 범위 요청의 입력 검사 (NFR2.446, BR441.1)

| 갈래 | 결과 |
|---|---|
| `scope=org`만 | 조직 범위 |
| `scope`가 'org'가 아님 | 400 `scope` |
| `scope`와 `spaceKey`·`intentKey` 함께 | 400 `scope` |
| `scope`가 두 번 | 400 `query`(지금 이름 두 번 규칙) |
| 셋 다 없음 | 400 `scope`(지금 그대로) |
| POST 본문 `scope: 'org'` | 같은 규칙. Origin 검사, 1 KiB, JSON 전용은 그대로 |

- 서버 안 범위 형은 `{ spaceKey } | { intentKey } | { org: true }`이다. `placeOf`의 org 갈래는 키를 찾지 않고 `{ kind: 'org', key: 'org', label: 'organization' }`을 준다. `key: 'org'`는 캐시·작업 키 안에서만 쓴다. 응답의 `scope`는 org일 때 key를 싣지 않는다(BR441.2). 응답 만들기 한 곳에서 지운다.

## SD-2. 바깥으로 보내는 조직 묶음 (NFR2.441·2.442·2.444)

- **원문 0건.** 조직 층은 숫자·열거 값·허용 목록 라벨만 만든다. 라벨은 지금 `names.label()`(정리·120자·가명)을 지난다. U34 JSON 자리 표에 조직 자리(합계 subject org, 스페이스 요약 subject)를 더한다. 자리 표 밖 문자열이 있으면 시험이 실패한다.
- **사람 사실 0건.** `buildFactPack`의 org 갈래는 사람 층을 만들지 않는다. 사람 문 답은 이름 대조기에만 쓴다.
- **라벨 가명.** 조직 전체 인텐트의 레인 이름과 사람 문 답으로 대조기를 만든다(지금 두 대조기 그대로). 가리기 후보 '<프로젝트>/<스페이스>'도 처음부터 이름표를 만드는 라벨 묶음에 들어간다(성능 설계 PD-3 라벨 가리기). 그래서 프로젝트 이름 속 사람 이름도 같은 표로 가명이 된다. 이름표는 한 번만 만든다. 가리기 접미사 ' #k'는 ASCII 숫자라 이름이 될 수 없다. 시험 입력에 "앞 120자가 같은 두 라벨"과 "사람 이름이 든 프로젝트 이름"을 넣는다.
- **판 3.** `FACT_PACK_SCHEMA_VERSION`을 바꾸지 않는다. `FACT_SUBJECT_KINDS`에 org를 더한다. `FACT_SOURCES`에 두 이름을 더한다: `u11.spaceStatus.blocked`, `u4.timeline.waitMax`. 동의 모달이 보이는 사실 종류·필드 목록은 바뀌지 않는다. 동의의 `packSchemaVersion` 대조는 그대로다.
- **용어 풀이.** 새 source 둘은 `term-of-source.ts`에 넣지 않는다. 용어집 여섯에 맞는 용어가 없기 때문이다. 그래서 termId가 없다. 기존 source를 쓰는 사실(비용·결정 등)은 지금처럼 termId가 붙는다.

## SD-3. 보내기 전 확인과 장부 (NFR2.443, NFR1.449)

- POST 14단계·미리보기 검사는 범위 종류에 갈래가 없다. org는 `placeOf`와 묶음 만들기만 다르다.
- 장부의 미리 적기는 동기 구간이다(U36 PD-1). 그래서 다른 범위끼리의 동시 POST도 남은 횟수를 넘지 않는다.
- 동의는 받는 곳·묶음 판에 묶인 기록 하나다. org에서도 그 기록을 본다(Q4 A).

## SD-4. 로그와 시험 격리 (NFR2.445·2.447·2.449)

- 로그 줄은 그대로이고 `scopeKind`에 'org' 값만 생긴다. 줄마다 키 목록 시험(U36 `logs.test.ts` 방식)을 org 호출로 돌린다.
- 새 서버 시험 파일 첫 두 줄은 `installNoNetwork()`다.
- 웹 시험은 조회·POST를 주입한다. e2e는 첫 서버(샘플)와 둘째 서버(흉내)만 쓴다.

## SD-5. 되돌리기 (NFR6.444, BR445.1)

- 캐시 형식 `keyOf`는 `scopeKind`에 org를 받고, `scopeKey`는 지금 규칙(1자 이상)으로 'org'를 받는다. 항목 판(2)은 그대로다.
- 이전 판(U36·U43·U42) 형식은 org 파일을 corrupt로 판정하고 그 파일만 지운다. 고정 사본 시험은 U36 `rollback.test.ts`처럼 이전 판 `keyOf` 규칙을 시험 안에 고정해 둔다. 이 사본은 그대로 org를 거부해야 한다.

## SD-6. 경계 (NFR11.441)

- 특이점 문의 메서드 `spaceStatuses({ asOf })`는 특이점 서비스가 내보낸다. 브리핑 쪽은 문 타입(구조 타입)으로만 받는다.
- 새 ESLint 규칙은 없고 메시지 수 56 그대로다. 다만 순수 파일 목록은 이름으로 늘린다(검토 R-05). `eslint.config.js`의 `BRIEFING_PURE_FILES`에 `fact-drafts`·`org-pack`을 더하고, 웹 `briefing/` 순수 파일을 막는 블록(같은 목록 방식, 없으면 U43 glossary 블록처럼 값 전용 블록)에 `org-line-state`를 더한다. 그러면 시계·파일·네트워크 금지가 새 파일에도 걸린다. 같은 메시지를 쓰므로 수는 늘지 않는다.
- 웹: 조직 줄은 `u11-briefing/briefing/`(`briefing` 청크)이고, 문은 `u11-briefing/boundary.tsx`다. u3 대시보드는 자리 id만 안다(ADR-007).

## SD-7. 접근성 (NFR3.441·3.442, NFR4.441)

| 자리 | 정함 |
|---|---|
| [브리핑 보기] | Cloudscape `Button variant="inline-link"`, `ariaExpanded`·`ariaControls`(카드 감싸기 id) |
| 펼친 카드 | 변경(2026-11-19 코드 생성, 요청자 A): `headingLevel={2}`(h1 바로 아래라 h3이면 axe heading-order 위반). 처음 설계: `BriefingPanel headingLevel={3}` → `BriefingCard` 머리 `Header variant="h3"`. 머리 안의 지금 span(`data-testid="briefing-head"`, `tabIndex={-1}`)에 `useId()`로 만든 id를 단다. 카드가 여럿이어도 id가 겹치지 않는다. 감싸기는 `role="region"`이고 `aria-labelledby`가 그 id를 가리킨다(검토 R-08) |
| 팀 링크 | Cloudscape `Link href="#atlas-team-status"`(`onFollow`). 누르면 기본 이동을 막고 그 순간 `document.getElementById`로 대상을 찾는다. 있으면 `scrollIntoView({ block: 'start', behavior })`와 `focus({ preventScroll: true })`를 한다. `behavior`는 `matchMedia('(prefers-reduced-motion: reduce)')`면 'auto', 아니면 'smooth'다. 대상이 없으면 셸 이동으로 `/explore`다 |
| 팀 상황 대상 | TeamStatus 머리 `Header` 안의 글자를 span으로 감싸고 `id="atlas-team-status"`·`tabIndex={-1}`을 단다(카드 머리 span과 같은 방식). 초점이 가면 화면 읽기는 그 글자('팀 상황')를 읽는다(검토 R-08). TeamStatus는 불러오는 중·실패·내용 상태에서 이 머리를 그리고, 스페이스가 0개일 때만 아무것도 그리지 않는다 |
| 대상이 없는 경우 | 조직 줄은 `briefing` 청크에 있고, 이 청크는 TeamStatus가 든 `anomalies` 청크를 정적으로 가져온다(`AnomalySlot`). 그래서 조직 줄이 보일 때는 TeamStatus 모듈도 이미 받아져 있어, 그 지연 자리는 곧바로 불러오는 중 머리를 그린다. 대상이 없는 경우는 사실상 스페이스 0개뿐이고, 그때 `/explore`(조직 탐색)가 팀을 찾는 곳이다 |
| '(AI 생성)' | 카드와 같은 `TintedBadge`(U38 대비 표 안의 뜻) |
| 불러오는 중 | 줄 자리에 `aria-busy="true"`, 높이는 U37 본문 줄 높이 토큰 한 줄 |

- 문구는 `briefing-messages.ts`에 ko·en 쌍으로 둔다. 지금 쌍 시험(U33)이 키를 모두 훑는다.
