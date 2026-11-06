# 보안 설계 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-requirements/{security-requirements.md, tech-stack-decisions.md}`(NFR2.11~NFR2.13, NFR3.11~NFR3.14, NFR4.11, NFR5.11, NFR6.11, NFR7.11, NFR7.12, NFR8.11, NFR11.11), `construction/u11-intent-detail/functional-design/rules.md`, `construction/u10-visual-kit/nfr-design/security-design.md`(style prop 규칙), `src/web/app-shell/router.ts`, `eslint.config.js`.
>
> 인증·인가·암호화 경계는 없다(화면만). 아래는 주소 입력과 글자 그리기, 기존 경계를 지키는 장치다.

## 1. 주소 입력 (NFR2.11)

- `parseDetailQuery(params, hasTraceSlot)` 순수 함수 하나가 tab·focus를 정한다: tab ∈ {summary, timeline, decisions, outputs, trace(자리 있을 때)} 아니면 BR84.1 추론(event → decisions, output → outputs, 그 밖 summary). focus ∈ {first-A} 아니면 null. 나머지 query는 지난 U4 처리 그대로.
- query 값은 상태 값으로만 쓰고 HTML·style·URL 경로에 끼우지 않는다. 주소를 만드는 곳은 `intentDetailHref` 하나(URLSearchParams로 인코딩).
- `replaceLocation(href)`는 같은 출처의 앱 안 경로만 받는다: `/`로 시작하고 두 번째 글자가 `/`·`\`가 아니며, `new URL(href, location.origin).origin === location.origin`일 때만 `history.replaceState`. 아니면 아무것도 하지 않는다(던지지 않음). 지난 `navigate`에는 이런 검사가 없으므로 같은 검사를 `navigate`에도 더한다(앱 안 링크는 모두 통과 — 동작 그대로).
- 시험: 모르는 tab·focus, `<script>` 글자가 든 tab 값, `?tab=trace` + 자리 없음 → BR84.1 기본값, `replaceLocation`·`navigate`에 `//evil`·`/\evil`·`https://evil.example/x`를 넣으면 주소가 바뀌지 않고 던지지 않음.

## 2. 글자로만 그리기 (NFR2.12)

- 간트 툴팁·막대 이름, 그래프 점·묶음 aria-label, 단계 경계선 이름, LiveRegion 문장은 기록 글자를 React 글자 자식·SVG `<text>`·속성 값으로만 넣는다. 지난 그래프의 "기록 글자는 SVG `<text>` 자식으로만" 규칙을 이어 간다.
- 시험 벡터: 단계 이름·사람 이름 = `<img src=x onerror=alert(1)>` → 글자 그대로, `img` 요소 없음.

## 3. CSP·자원 (NFR2.13)

- 색은 `var(--atlas-…)` 참조만 style prop으로(React CSSOM — CSP에 막히지 않음), 빗금은 SVG `<pattern>`(같은 문서 안), 외부 자원 없음.
- 확인: 끝-끝 `watchCsp` 위반 0건(새 탭 넷 + 확대 상태).

## 4. 데이터 (NFR4.11, NFR5.11)

- 큰 시험 인텐트는 실행 때 임시 폴더에 생성(지어낸 이름·고정 시드), 저장소에는 생성 함수만. 화면은 읽기 API만 부른다.

## 5. 견고함 (NFR6.11)

| 입력 | 처리 |
|---|---|
| 사건 0개 | 그래프·미니맵 대신 BR86.6 문구, 피드는 지난 빈 문구 |
| 실행 0개 | 간트 대신 BR85.3 문구, 요약 경과·대기 0시간 |
| 결정 1개·전체 길이 = 최소 범위 | 확대·좌우 버튼 disabled(BR86.2) |
| 모르는 phase | neutral 칩 + "기타"(BR85.1) |
| 상태 파일 없음(checklist 빈 배열) | 지난 rows.ts 규칙(시작 순) |
| hasAudit false | 요약 숫자 "시간 기록 없음"(BR84.5) |

## 6. 접근성 장치 (NFR3.11~NFR3.14, NFR8.11)

| 장치 | 내용 |
|---|---|
| axe 상태 목록 | 탭 넷(라이트·다크), 간트 툴팁 열림, 단위 줄 펼침, 그래프 확대 상태, 점 상세 열림, 피드 "전체 보기", 결정 0개·실행 0개 — U10 공용 `axeViolations`로 모아 마지막에 한 번 단언 |
| 키보드 시나리오 | 끝-끝 하나: Tab으로 탭 줄 → 좌우로 summary·timeline·decisions·outputs 차례로 → timeline: 단위 줄 펼침 버튼 Enter → 막대 영역 Tab → ↓·→ → Enter(단계 고르기) → decisions: [확대]·[왼쪽으로]·[확대 해제] 버튼 → 그래프 영역 Tab → → 묶음에서 Enter(확대) → 점에서 Enter(상세) → Esc(그 점으로) → 미니맵 손잡이 → ←·PageUp |
| 이름·역할 | 간트 `role=list`·`listitem`+이름, 펼침 `button aria-expanded aria-controls`, 그래프 점·묶음 `button`+이름, 미니맵 `slider` 이름·min·max·now·valuetext, LiveRegion `aria-live=polite` |
| 색만으로 뜻 없음 | 페이즈 칩 + 글자, 빗금 + 범례 "승인 대기", 진행 중 → + "진행 중", 묶음 원 + 개수 |
| 언어 | 시각은 VisualKit `formatDateTime`(앱 언어, 브라우저 시간대), 새 문구 `u4.*`(ko·en) |

## 7. 경계와 호환 (NFR7.11, NFR7.12, NFR11.11)

- ESLint: 지금 웹 제한 목록에는 U4 화면이 U5·U9 화면을 가져오는 것을 막는 규칙이 없다(U7·U8 전체 차단만 있음). 그래서 `src/web/u4-decisions-time/**` 블록을 더해(`WEB_RESTRICTED_PATHS`·`PATTERNS` 상수를 그대로 다시 담고) `src/web/u5-cost/**`, `src/web/u6-governance/**` 화면 본체, `src/web/u9-traceability/**` 가져오기를 막는다(자리 연결은 등록으로만). 경계 린트 시험(`tests/u11-intent-detail/server/lint-boundaries.test.ts`): U4 화면에서 `../u5-cost/…` 가져오기 → 오류, `../u9-traceability/…` → 오류, 기존 U8 금지 유지. 사람 결정 판정은 `src/shared/time-rules` 하나(`isHumanDecision` 내보냄), 서버 U4 함수와 같은 결과임을 시험(같은 고정 사건 벡터에 둘 다 적용).
- 지난 시험 기대값 변경은 frontend-components.md 7절 목록대로, 확인 수 유지, 이유는 코드 요약에.
- 시연 장면 1~8: `demo.spec.ts`가 그대로 강조 대상을 찾는다(장면 3·4·6 주소만 바뀜, 선택자 그대로).
