# 신뢰성 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`reliability-requirements.md(NFR6.41~NFR6.44, NFR6.47, NFR8.5, NFR10.7, NFR11.7, NFR9.12, NFR7.12, NFR7.13), `logical-components.md`, U4 `reliability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR6.41 깨진 필드 | `fields.ts`의 함수는 예외를 던지지 않고 `{ value, broken }`을 돌려준다. 묶음 만들기는 인텐트마다 try로 감싸 예상 밖 예외도 그 인텐트의 깨진 수로 세고 계속(U4 `failedEntries`와 같은 방식) |
| NFR6.42 센트 정수·성질 | 모든 합은 `money.ts`의 `addCents`(정수 확인)로. 성질 시험 `tests/u5-cost/server/summary.property.test.ts`: 시드 고정 생성기(새 의존 없음, U4 `time-rules.property` 방식)로 500조 — level별 (a)~(d) 성질 |
| NFR6.47 안전 범위 | `parseCents`: 정규식 통과 뒤 정수부 자릿수 ≤ 8(10^8 달러 = 10^10 센트)만 받고 그 밖은 broken. 설계 한계(단계 20,000 × 10^10 센트 = 2×10^14)는 안전 정수(약 9×10^15) 안이라 합산 넘침은 실제로 일어나지 않는다. 그래도 `addCents`는 불변식 점검으로 결과가 `Number.isSafeInteger`가 아니면 마지막에 더한 단계를 broken으로 돌리고 그 단계를 뺀 합을 쓴다. 시험은 상한을 낮춘 시험용 값(주입)으로 '빼고 다시 더함'을 확인한다 |
| NFR6.43 캐시 | 묶음은 소속·하니스·상태를 담지 않으므로 열쇠는 snapshotId 하나다. 조직 지정은 요청 때 C11 `listIntents()`에서 받으므로, NFR6.43 원문('snapshotId 또는 계층 상태가 바뀌면 다시 만든다')과 달리 조직 지정 저장 뒤 묶음을 다시 만들 필요가 없다(결과는 같음: 다음 요청에 새 소속). 시험: 같은 snapshotId에서 조직 지정을 바꾸면 다음 `/cost/summary`의 줄이 새 조직으로 나온다. 스냅샷 맞추기는 `logical-components.md`의 다시 확인 반복(5번 넘으면 409 READ_IN_PROGRESS) |
| NFR6.44 실제 형식 고정 입력 | `tests/u5-cost/fixtures/real-shape/`: 이 저장소 기록과 같은 모양의 지어낸 STAGE_COMPLETED 조각(반올림 차이 4.33 + 0.42 / 4.76, `Cost USD: null`, `모델=null`, 같은 클론 같은 단계 둘, Unit만 다른 둘, 줄어드는 누적값, 클론 둘, 기간 밖, 깨진 값). `.prettierignore`에 한 줄, 지어낸 값만인지 확인하는 시험(U4 `fixtures-check` 방식) |
| NFR8.5 시간대 | `period.ts`의 `createPeriod({ timeZone, now })`. 서버 기본값은 `Intl.DateTimeFormat().resolvedOptions().timeZone`과 `new Date()`를 `index.ts`에서만 넘긴다(ledger 안에서는 시계를 읽지 않음, ESLint 선택자로 금지 — U4 time-rules와 같음). 화면은 `meta.timeZone`으로 preset 날짜를 만든다(`Intl` + 그 시간대) |
| NFR10.7 빈 상태 | 화면이 `hasCostEver`·`includedIntentCount`로 두 빈 화면을 가르고, 칸은 `status`·`noInfoReason`으로 '정보 없음 (이유)'. 불러오기 실패는 U4 `use-load` 오류 상태 → '불러오지 못함' |
| NFR11.7 경계 | 위 ESLint 규칙. U7·U8은 `src/server/u5-cost/index.ts`의 `costSummary`만 import |
| NFR9.12 커버리지 | `vitest.config.ts`: `server`·`web`·`memory` 프로젝트 include에 `tests/u5-cost/**`, `thresholds`에 `'src/server/u5-cost/ledger/**': { lines: 95 }`(전체 80 그대로) |
| NFR7.12 접근성 | `ShareBars`는 Cloudscape `Table`(열: 이름, 막대, 금액, 비율). 막대는 장식(`aria-hidden`)이고 금액·비율 글자가 같은 줄에 있다. 막대 색은 Cloudscape 디자인 토큰(파랑 계열, 라이트·다크 3:1 이상 확인을 시험 하나로 — 토큰 색 값으로 명암비 계산). '*' 바로 뒤에 시각적으로 숨긴 글자 '(추정치)'(Cloudscape `Box` + 화면 밖 글자 클래스)를 두고 화면에 보이는 각주를 함께 둔다(역할 없는 `span`의 `aria-label`은 무시될 수 있어 쓰지 않음). 시험: 접근성 트리에서 '$6.28* (추정치)'로 읽힘(`getByText`/이름 계산). 표 줄 이동은 이름 칸의 Cloudscape `Link`(Tab·Enter) |
| NFR7.13 문구 | `messages.ts` ko·en, i18n 키 같음 시험 |

## Assumptions & Open Questions

- 열린 질문(이어짐): 작업트리마다 기록 도구 원장이 따로인지 코드 생성 단계에서 `.claude/tools/aidlc-usage.ts`로 확인한다. 그 전까지는 줄어든 누적값 수(NFR6.46)가 신호다.
