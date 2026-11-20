# 보안 설계 — U45 u45-briefing-export-diff

> 입력: NFR 요구 `security-requirements.md`(NFR2.451~2.458, NFR11.451, NFR3.451, NFR4.451, NFR5.451, NFR9.451, 검토 반영판), 기능 설계 BR451.3·BR453.2·BR453.5·BR453.6·BR454.1·BR454.2, project.md Forbidden 세 규칙, 성능 설계 PD-1~PD-7, 지금 코드(2026-11-20 조사: `export/escape.ts` `escapeMarkdownText` 22~29, `app-shell/registry.ts` `SlotProps` 32~36, `briefing/service.ts` `pseudonymsOf` 746~750, `briefing/privacy.ts` `hasPseudonym` 505, `eslint.config.js` `BRIEFING_PURE_FILES` 517~535)
>
> 이 단위는 바깥으로 새로 보내는 것이 없다. 새 요청 경로·새 질의 이름·새 설정·새 파일 종류도 없다. 차이는 서버 메모리의 캐시 항목으로 계산하고, 내보내기 파일은 사람이 자기 컴퓨터에 내려받는다.

## SD-1. Markdown 절의 이스케이프 (NFR2.451·2.452, BR451.3)

| 항목 | 정함 |
|---|---|
| 한 곳 | `summaryMarkdown`의 절 붙이기 도우미만 이스케이프한다. 제목, 줄 이름(label), 글자(text), 근거 낱말 넷 모두 `escapeMarkdownText`를 지난다. 시각 줄도 u11이 `lines`로 올린 글자이므로 같은 길을 지난다 |
| u11 쪽 | `report-section.ts`는 `#`·`-`·`*`·백틱 같은 Markdown 기호를 결과 글자에 넣지 않는다. 줄 머리의 '- '와 '## '는 web-u8이 붙인다 |
| 근거 id | web-u8이 `/^f-[1-9]\d{0,3}$/`에 맞는 id만 남긴다. 서버의 사실 id 꼴(`verify.ts`·`cache-codec.ts`의 `^f-[1-9]\d*$`)과 같은 모양이고, 네 자리까지로 묶었다(검토 R-09). 맞지 않으면 그 id만 버리고 줄은 남긴다. 남은 id가 0개면 '(근거: …)' 꼬리를 붙이지 않는다 |
| 줄 수 | 구조 만들기가 낼 수 있는 줄은 많아야 20개다(시각 둘·데이터 바뀜 하나·문장 14·판정 하나·요약 버림 하나·버린 수 하나). web-u8 상한은 그보다 넉넉한 24개다. 구조의 `lines`가 24개를 넘으면 앞 24개만 쓴다(구조가 망가져도 파일이 끝없이 길어지지 않게). 최대 구조(20줄)에서 맨 끝 '버린 문장' 줄이 남는 시험을 둔다(검토 R-09) |
| 시험 | 가짜 구조의 네 칸에 `# * _ [ ] ( ) \| < > ! ~` 백틱, 줄바꿈, `[a](b)`, `![a](b)`, `<https://x>`, `www.x.y`를 넣고 만든 Markdown을 U8 시험의 GFM 렌더로 그린다. 링크·이미지·제목(절 머리 하나 말고)·표·목록 밖 줄·`script` 0개. 근거 id `f-3` 남음, `f-x`·`[f-1](u)`·빈 글자 버림 |

## SD-2. 화면 글자 (NFR2.453, FR6.7)

- 보고 절, 카드 차이 줄, 사라진 안건 글자는 모두 React 글자 자식이다. `dangerouslySetInnerHTML`·마크다운 렌더 없음(`react/no-danger` 린트 그대로).
- 사라진 안건의 근거는 지금 `BriefingSentence` 부품(근거 펼침)을 그대로 쓴다. 근거 값도 글자 자식이다.
- 시험: 모델 글자와 label에 `<b>x</b>`, `<script>`를 넣어도 화면에 그 요소 0개, 글자는 그대로 보임.

## SD-3. 응답의 diff 필드 (NFR2.455·2.456, BR453.6)

| 항목 | 정함 |
|---|---|
| 모양 | `BriefingView.diff?: { previousGeneratedAt: string; newItems: readonly number[]; goneItems: readonly BriefingSentence[]; pseudonymsKept?: true }` |
| 싣지 않는 것 | 직전의 요약·판정·특이점·다음 결정·packHash·keyId·모델·비용·토큰 수. 직전의 사라지지 않은 안건 |
| `pseudonymsKept` | 직전 가명표가 없고 사라진 안건 글자나 근거 label에 '사람 N'이 남을 때만 true. 카드는 이 값으로 안내 줄을 보인다. 웹에 '사람 N' 판정 규칙을 두지 않는다(규칙은 서버 `privacy.ts` 하나) |
| 계약 | 더하기만 한다(NFR5.451). 기능 설계 `entities.md` BriefingDiff에 `pseudonymsKept` 변경 줄을 단다(이 설계, 2026-11-20). 계약 요약 C50에도 코드 생성 기록 때 변경 줄을 단다 |
| 시험 | done 응답 `diff`의 키 목록 정확 일치(`previousGeneratedAt`, `newItems`, `goneItems`, 있을 때 `pseudonymsKept`), 직전 요약 글자가 응답 JSON 어디에도 없음, 캐시 파일 형식 시험 그대로 |

## SD-4. 직전 가명표 읽기 (NFR2.455·2.456, BR453.2·453.5)

- 서비스에 `peekPseudonyms(packHash)`를 더한다. `this.pseudonyms.get(packHash)`만 하고 `keepPseudonyms`를 부르지 않는다. 직전 묶음 되돌리기에만 쓴다.
- 다른 묶음의 표는 쓰지 않는다(U34 BR347 그대로). 직전 표가 없으면 직전 글자는 '사람 N' 그대로이고, 그 label 근거는 ItemKey에서 빠진다(PD-1).
- 시험: diff가 있는 GET 뒤 `pseudonyms`의 키 순서에서 직전 packHash 자리가 그대로이고, 지금 packHash가 맨 뒤다. 표가 401개가 되어도 직전 표가 갱신되지 않아 먼저 밀려난다.

## SD-5. 내보내기 파일의 이름과 구조의 수명 (NFR2.454·2.457·2.459)

| 항목 | 정함 |
|---|---|
| 파일의 이름 | 실제 데이터 모드에서는 가명을 되돌린 이름이 PDF·PNG·Markdown에 들어간다. 조직 묶음에는 사람 사실이 없으므로(U44 Q3 A), 이름은 스페이스·프로젝트 라벨이나 모델 글자에 이름이 있을 때만 들어간다. 따로 안내 문구는 두지 않는다. 절은 내보내기 전에 보고 화면에 그대로 보인다 |
| 메모리에만 | `ReportExportSection`은 `SummaryTab`의 ref와 u11 부품의 렌더 값에만 있다. `localStorage`·`sessionStorage`·IndexedDB·쿠키·로그·서버 요청으로 나가지 않는다. 보고 화면을 떠나면 ref와 함께 없어진다 |
| 콘솔 | 보고 절은 `failureLog`를 주지 않아 조회 실패에도 콘솔 0건이다. 폴링 실패도 조용히 버린다. 내보내기 실패는 지금 U8 줄(`u8-export-failed`, 형식과 오류 이름만) 그대로다 |
| 서버 로그 | 새 로그 줄 없음. 차이 계산은 로그를 남기지 않는다. 기존 브리핑 로그 줄의 필드 목록 그대로다 |
| 시험 | 화면 시험에서 절이 뜨고 generating → done → Markdown·PDF 내보내기까지 `console.*` 0건, `Storage.prototype.setItem` 0건, `fetch`는 첫 조회와 폴링 경로만. 서버: 차이가 있는 응답 동안 로그 줄 수가 지금 시험의 기대값 그대로 |

## SD-6. 경계 (NFR11.451, BR454.1)

| 항목 | 정함 |
|---|---|
| 자리 콜백 자리 | ADR-U45-1. `SlotProps`에 선택 필드 `onSection?`을 더한다. 문맥(`context`)은 지금처럼 글자 값만이다 |
| 공유 형 | 이미 있는 `src/shared/contracts/reports.ts`(U8 보고 계약, `index.ts`가 이미 내보냄)에 `ReportExportLine`·`ReportExportSection`을 더한다. 새 파일도, 새 내보내기 줄도 없다(검토 R-04). 앱 셸 `registry.ts`는 `import type`으로만 가져온다(묶음 0B, 린트의 shared 허용 그대로) |
| web-u8 | **새 가져오기**: `SummaryTab`이 web-u3 `slots.tsx`의 `useSlot`을 쓴다. 지금 U8 파일은 u3를 가져오지 않는다. U8 린트 블록에 u3를 막는 패턴이 없어 허용되고, `u8Whole`이 U1~U7의 U8 가져오기를 막으므로 순환이 생기지 않는다(검토 R-06). 그 밖에는 공유 형만 쓰고 u11을 가져오지 않는다 |
| u11 `report/` | 지금 u11 웹 경계 블록(앱 셸·visual·api·shared만)이 폴더 전체에 걸린다. `briefing/`·`anomalies/`를 가져오지 않는 것은 check-bundle 금지 청크 단언(PD-6)이 막는다. 새 린트 블록을 만들지 않는다(메시지 수 56) |
| 서버 순수 | `BRIEFING_PURE_FILES`에 `'diff'`. 시계·파일 시스템·네트워크 금지 규칙을 받는다 |
| 시험 | 린트 녹색, 메시지 56, web-u8 → u11 가져오기 0건(지금 경계 시험), `diff.ts`에 `Date.now()`를 넣은 린트 시험 오류. U8 → U3 `slots.tsx` 가져오기는 금지 목록에 없으므로 경계 시험을 바꾸지 않는다. 코드 생성 첫 단계에서 U8을 다루는 경계·가져오기 시험이 허용 목록 방식인지 확인하고, 그렇다면 그 목록에 이 한 줄을 더하고 이유를 코드 요약에 적는다 |

### ADR-U45-1. 보고 절 콜백을 `SlotProps`의 선택 필드로 둔다

- **Context**: 기능 설계 BR454.1은 자리 문맥에 콜백 `onSection`을 싣는다고 했다. 그런데 `SlotProps.context`는 `Readonly<Record<string, string>>`이고, `SlotProps`를 쓰는 웹 파일 21개(자리 id 36개)가 `context.spaceKey`처럼 글자로 읽는다. 문맥 형에 함수를 넣으면 그 모든 자리에서 형이 `string | 함수`가 되어 타입 검사가 깨진다.
- **Decision**: `SlotProps`에 `readonly onSection?: (section: ReportExportSection | null) => void`를 더한다. `reports.org-briefing` 자리만 이 값을 넘기고 받는다. 문맥에는 글자 값 `timeZone`만 싣는다. 기능 설계 BR454.1에 변경 줄을 단다.
- **Consequences**: 다른 자리 부품은 바뀌지 않는다. 앱 셸 형에 보고 전용 이름이 하나 생긴다. 진입 묶음 증가는 없다(형만). 계약 C59에 변경 줄이 하나 붙는다.
- **Alternatives Rejected**: (a) 문맥 형을 `Record<string, unknown>`으로 넓힘: 모든 자리에서 형 좁히기가 필요해 바뀌는 파일이 많고 실수할 여지가 크다. (b) 앱 셸에 React 문맥(`createContext`)을 새로 둠: 앱 셸 파일이 하나 늘어 진입이 커지고, 자리와 공급자의 짝이 코드에서 보이지 않는다. (c) 등록에 '보고 내보내기 절' 항목 신설: 기능 설계 BR454.1이 버린 안 그대로다.
- **보안**: 콜백은 같은 페이지 안의 함수 호출이다. 바깥으로 나가는 길이 없고, 받는 쪽(web-u8)이 이스케이프를 맡는다(SD-1).

## SD-7. 접근성 (NFR3.451, NFR4.451)

| 자리 | 정함 |
|---|---|
| 보고 절 머리 | `Header variant="h2"`. 보고 영역의 '기간 요약'이 `Box variant="h2"`이고 표 머리가 h3이라, 같은 h2 높이에 둔다(heading-order 위반 없음) |
| 'AI 생성' | `TintedBadge`(U38 대비 표 안의 뜻, 4.5:1) |
| 불러오는 중 | 글자 한 줄, 스피너 없음. 절 감싸기에 `aria-busy="true"` |
| 상태 줄 | 다른 상태도 글자 한 줄이다. 실시간 알림(`aria-live`)은 두지 않는다. 보고 화면을 연 사람이 찾는 내용이 아니고, 폴링이 바뀔 때마다 읽히면 방해가 된다 |
| 카드 '새로' | `TintedBadge`. 번호 옆 글자이고 화면 읽기는 '새로'를 읽는다 |
| 사라진 안건 | Cloudscape `ExpandableSection`(키보드·`aria-expanded` 기본), 처음 접힘, 머리 글자 '사라진 안건 m' |
| 색·글자·간격 | 토큰에서만(U37 정적 시험) |
| 시험 | e2e axe 두 테마: 보고 화면(절 shown), 차이 있는 카드(펼침 닫힘·열림). 등급 상관없이 위반 0 |
