# 보안·품질 요구 — u22-value-kit

> 입력: `construction/u22-value-kit/functional-design/functional-spec.md`·`rules.md`, `inception/requirements-analysis/requirements.md`(NFR2·3·6~11), `inception/contract-design/contract-summary.md`(C43), `inception/practices-discovery/team-practices.md`, codekb `technology-stack.md`. ID는 인셉션 NFR 번호에 단위 번호(22)를 붙인 하위 번호다.
>
> 이 단위는 데이터·네트워크·저장이 없는 표시 전용 부품(library)이라 보안 표면이 좁다 — 요구는 렌더 안전·접근성·견고성·호환·품질에 집중된다.

| ID | 요구 | 출처 | 검증 |
|---|---|---|---|
| NFR2.221 | 부품에 들어오는 모든 글자 값(noteText·title·description·periodLabel 등)은 React 글자 자식으로만 렌더한다 — HTML 문자열 주입 경로 없음 | NFR2 | 단위 시험(위험 문자 입력이 글자 그대로 보임) |
| NFR2.222 | 부품·형식 함수는 네트워크 호출·저장 접근·전역 상태 변경을 하지 않는다(visual-kit 데이터 무지 경계) | NFR2·NFR11 | ESLint 경계 + 코드 검토 |
| NFR3.221 | 칩·빈 상태를 쓰는 화면은 axe 위반 등급 무관 0건(라이트·다크) — 부품 자체는 jsdom 단위 시험으로 role·aria 속성(기호 숨김, aria-expanded, 포커스 복귀)을 단언하고, **델타 색 변수 3종의 라이트·다크 대비는 칩이 처음 화면에 등장하는 U24·U25의 e2e axe가 검증**(두 테마 모두 — 검토 R-03 지정) | NFR3, team.md | 단위 시험 + U24·U25 e2e |
| NFR3.222 | 펼침(Popover)은 키보드만으로 조작 가능 — Tab 포커스, Enter/Space 열기, Esc 닫기, 닫으면 아이콘으로 포커스 복귀 | NFR3 (AC5.1.2) | 단위 시험 |
| NFR6.221 | 비정상·경계 입력에서 던지지 않고 아래 **입력→표기 표**(검토 R-01 해소 — 시험 기대값)대로 떨어진다 | NFR6 (FD 검토 Major) | 단위 시험(아래 표 전 행) |
| NFR7.221 | 기존 형식 함수·기존 부품의 동작 불변 — 새 함수·새 부품은 추가만 | NFR7·NFR8 (BR203.3) | 기존 시험 전부 녹색 |
| NFR8.221 | 새 문구(상태 4종·일 단위·빈 상태 톤)는 ko·en 둘 다 messages 키로 — 하드코딩 리터럴 금지. 로케일은 visual-kit의 기존 messages 컨텍스트에서 받는다 | NFR8 (FD 검토 Minor) | ko·en 쌍 단위 시험 |
| NFR9.221 | 새 순수 로직 파일(칩 표기·색 매핑 계산, 형식 함수 — 파일 구획은 코드 계획이 명명)은 **PATH_TARGETS에 등재 확정** — 이 단위 시험만으로 95% 이상(신설 순수 파일 선례는 100%, team.md). 등재 제외 파일 없음 | NFR9, team.md (검토 R-02 확정) | vitest 커버리지 |
| NFR10.221 | initial 번들 추가분은 U22 verify에서 실측 — 한도 709,610B를 넘으면 이 단위 안에서 지연 분리(전달 계획 Q2 A). **실측 추가 바이트와 후속 단위(U24·U25·U28)용 잔여 여유를 이 단위 code-summary에 기록**(검토 R-04). 새 실행 의존 0 (`package.json` 불변) | NFR10 | `scripts/check-bundle.mjs` + code-summary 기록 |
| NFR11.221 | 공용 시각 부품은 visual-kit 한 곳 — 칩·빈 상태·형식 함수를 다른 폴더에 중복 구현하지 않는다. **기존 ESLint 경계(visual-kit import 제한 — BR83.2 메시지, 지금 34개 중 하나)가 이미 덮는다 — 새 린트 규칙 불필요**(검토 R-03) | NFR11 | 기존 ESLint + 코드 검토 |

## NFR6.221 입력→표기 표 (시험 기대값 — FD 검토 R-01·R-03의 확정)

**DeltaChip** — pct는 **부호 있는 값**(C43 어댑터 `change×100` 그대로)으로 받고, 칩이 **절댓값을 half-up 정수 반올림**해 표기하며 부호 문자는 state에서 파생한다(up → `+`, down → `-`). 반올림 책임은 칩이다.

| 입력 | 기대 표기 |
|---|---|
| state=up, pct=+12.4 | `▲ +12%` |
| state=down, pct=-52.0 | `▼ -52%` |
| state=down, pct=+52.0 (부호 모순 입력) | `▼ -52%` — 절댓값+state 부호라 모순 입력도 안전 |
| state=up, pct=+0.3 (반올림 0) | `▲ +0%` — 반올림 결과 그대로(방향은 기호·글자가 전달) |
| state=up, pct 없음/NaN | `▲` + 상태 글자만(백분율 생략, 오류 없음) |
| state=none / new | `— 변화 없음` / `— 신규` (pct 무시) |

**moneyWhole(minorUnits, currency)** — 입력은 통화의 최소 단위 정수(USD 센트, KRW 원). 통화별 소수 자릿수는 함수 내부 표(USD 2, KRW 0). **0 쪽 절단(truncate)** — 절대 금액을 부풀리지 않는 방향(음수에서 floor는 절대값을 키우므로 쓰지 않음).

| 입력 | 기대 표기 |
|---|---|
| 297616, USD | `$2,976` |
| -150, USD | `-$1` (truncate — floor였다면 -$2) |
| 2976, KRW | `₩2,976` (소수 0자리 — 나누지 않음) |
| 0, USD | `$0` |
| NaN/비유한 | 빈 문자열 반환(던지지 않음 — 호출 화면이 조각 생략) |

**hoursWithDays(hours)** — 일 = hours/24, half-up 소수 1자리(부동소수점은 ×10 후 Math.round). `.0`은 뗀다.

| 입력 | 기대 표기 |
|---|---|
| 561 | `561h (23.4일)` / en `561h (23.4 days)` |
| 24 | `24h (1일)` (`.0` 제거) |
| 12 | `12h (0.5일)` |
| 0 | `0h` (병기 생략 — 0.0일은 무의미) |
| 음수/NaN | 병기 생략, 시간 값은 기존 시간 형식 규칙 그대로(던지지 않음) |

## 위협 고려

- 입력 문자열 주입: NFR2.221로 차단(React 글자 자식만, dangerouslySetInnerHTML 금지).
- 의존 공급망: 새 의존 0이라 신규 표면 없음(NFR10.221).
- 인증·인가·데이터 보호: 이 단위에 해당 없음 — 데이터와 통신이 없다.

## Assumptions & Open Questions

- 없음.
