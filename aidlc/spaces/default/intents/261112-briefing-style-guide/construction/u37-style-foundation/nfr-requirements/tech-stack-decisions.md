# 기술 선택과 그 밖의 비기능 요구 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/functional-design/functional-spec.md`·`rules.md`·`frontend-components.md`, `functional-design-questions.md`(Q1~Q5 모두 A), `inception/requirements-analysis/requirements.md`(NFR3·NFR4·NFR5·NFR7·NFR9·NFR11·NFR12), `inception/contract-design/contract-summary.md`, 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 확정 팀 관행(Code Style Q7 A — 색·간격 값은 토큰 파일에서만, 허용 목록은 요청자 승인), 직전 인텐트 U28의 색 고르기 조건(`tests/u28-visual-polish/server/agent-colors.test.ts`), 색 실측(git이 무시하는 `test-results/u37-palette/` 안의 임시 도구, 아래 2절).

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 토큰 | CSS 사용자 정의 속성(`tokens.css`, 진입) + TS 표(`tokens.ts`, 진입 밖) | 지금 `semantic-colors.css` ↔ `theme-values.ts`와 같은 짝이다. 빌드 도구나 새 의존이 필요 없다 |
| 색 | `semantic-colors.css` 변수와 `theme-values.ts` 표(두 파일 규칙) | SG-7, BR374.1 |
| 색 고르기 | 설치된 Cloudscape 테마의 `colorCharts*` 토큰(BR80.3 읽기 절차)과 U28 ΔE 도우미(CIE76) | U28 선례이고, 새 의존 없이 지금 시험 도구를 쓴다 |
| 아이콘 | Cloudscape `Icon`(`status-warning`·`status-pending`)과 `iconName`(`settings`·`caret-right-filled`). 설치된 판에 네 이름이 모두 있다(`node_modules/@cloudscape-design/components/icon/` 확인) | SG-12, Q4 A·Q5 A. 아이콘 그림은 이미 진입에 있다 |
| 정적 시험 | Vitest server 프로젝트의 순수 판정 함수 + 저장소 훑기(`node:fs` 읽기) | 팀 관행 시험 도구. 새 린트 플러그인(stylelint 등)을 들이지 않는다(NFR7) |
| 그래프 지연 분리(필요할 때만) | U30 `LazyPlace` + vite 수동 청크 + check-bundle 청크 조건 | 지금 cost-charts·report-charts와 같은 방식 |
| 새 실행 의존 | 없음 | NFR7. 새 폰트·아이콘 팩·CSS 라이브러리 금지 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR3.371 | **사람 레인 8색**(요청자 결정 — NFR 요구 Q1 A). `--atlas-g-person-1..8`에 이 순서로 넣는다: `colorChartsBlue11200`, `colorChartsGreen800`, `colorChartsBlue1700`, `colorChartsYellow1000`, `colorChartsBlue1300`, `colorChartsPaletteCategorical22`(= Pink700), `colorChartsPaletteCategorical23`(= Teal500), `colorChartsRed900`. 조건은 라이트·다크 각각이다. (a) 배경 `#ffffff`·`#161d26` 위 그래픽 대비 3:1. (b) 8색끼리 ΔE ≥ 10. (c) **플러그인 범위와 ΔE ≥ 10**. 모델·에이전트와의 비교는 뺀다. 사람 레인은 의사결정 탭 전용이고 그 탭에 모델·에이전트·플러그인 색이 없다(Q1 근거, 코드 확인). (d) `SEMANTIC_COLORS`의 모든 행 그래픽 값과 ΔE ≥ 10. (e) `ALL_THEME_VALUES`의 그래픽·글자 값, 상호작용 파랑(`#006ce0`/`#42b4ff`), 새 모델 4번과 같은 모드·다른 모드 모두 값 겹침 0. ΔE는 U28 도우미(sRGB → XYZ(D65) → Lab, CIE76)로 반올림 없이 ≥ 비교한다. **실측**: 대비 최소 라이트 3.0101 / 다크 3.7324(Blue1300), 8색끼리 ≥ 16.623, 플러그인과 ≥ 23.012, 의미 색과 ≥ 10.079(Pink700 ↔ phase.inception 라이트), 겹침 0. **여유가 두 곳 작다**(대비 0.0101, 의미 색 ΔE 0.079). Cloudscape 갱신으로 실패하면 기준을 낮추지 않고 멈춰 요청자에게 묻는다(다시 고르기 포함). 시험 머리와 코드 주석에 "사람 레인 색은 의사결정 탭 전용이며, 모델·에이전트 색과 같은 화면에 쓰려면 다시 고른다"를 적는다(모델·에이전트와 ΔE 10 미만 쌍 11개, 실측). 파랑 셋(Blue11200·1700·1300)은 지금 BR80.3 도우미의 이름 규칙(`kebabOf`)으로 읽히지 않는다. 그래서 도우미가 blue-1 단계 이름(`--color-charts-blue-1-300-…`)을 읽도록 고친다(기존 토큰 읽기 결과는 그대로). | 새 사람 레인 색 시험(토큰 이름·순서, (a)~(e)), 도우미 이름 규칙 시험, 기존 BR80.3 시험 녹색 |
| NFR3.372 | **모델 4번**: `colorChartsPaletteCategorical45`(= Orange700) `#983c02`/`#fca572`. 조건을 지키는 유일한 후보다. 실측은 다음과 같다. 대비 7.042/8.696, 다른 모델 8색과 ≥ 23.615, 에이전트와 ≥ 10.840, 새 사람 레인과 ≥ 11.504, 의미 색과 ≥ 10.766(kind.RV 라이트), 겹침 0. 옛 값(`#a84401`/`#f89256`)과 색상각 차이는 0.6°라 바뀜이 작다. 상태 medium 다크와 ΔE 11.514가 되어 SG-9 충돌이 사라진다. | U10 모델 색 시험 기대값(4번 토큰 이름, 단언 수 유지), 새 충돌 시험 |
| NFR3.373 | **중립 데이터 색·막대 바탕·상단 표시줄**: `--atlas-g-data-neutral` = `colorTextColumnHeader` `#424650`/`#b4b4bb`이다. 대비 9.444/8.229, 중립 의미 색과 ΔE 15.041, 의미 색 전체와 ≥ 15.041, 겹침 0이다. `colorCharts*` 회색은 모두 (a)·(d)·(e)에 걸렸다. `--atlas-g-data-track` = `colorBackgroundContainerContent` `#ffffff`/`#161d26`이다. 지금 다크 값 `#0f1b2a`는 테마와 달라서 테마 값으로 맞춘다. 바탕은 (e)의 대상이 아니다. `--atlas-shell-interactive` = 지금 값 `#7fc4ff`(두 모드 같음)이다. `#0f141a` 위 대비 9.903, 컨스트럭션 색과 ΔE 47.28/53.75, 앱 값과 겹침 0이다. 상단 표시줄 글자 `#ffffff`와 배경 `#0f141a`의 대비(4.5:1 이상)도 시험으로 고정한다(보안 요구 위협 메모). | 대비 시험(그래픽 3:1, 글자 4.5:1), 값 겹침 시험 |
| NFR3.374 | axe 위반은 등급과 상관없이 0건이다(라이트·다크). 새 아이콘은 aria-hidden 장식이고 뜻은 옆 글자가 전한다. 시연 시작 버튼의 접근성 이름은 문구 그대로다. 불러오는 중 칸은 움직이지 않고, 화면 읽기 문구는 그대로다. | 기존 e2e axe 라이트·다크 녹색 |
| NFR4.371 | 바뀐 문구(u7 시연 시작 ko·en, u9 읽기 문제 ko·en)는 ko·en 쌍이 그대로다. 새 문구는 없다. | 기존 메시지 쌍 시험 녹색 |
| NFR5.371 | 숫자의 의미, 계산, API 응답 모양은 그대로다. 바뀌는 기존 시험 기대값은 다섯 갈래다(히어로 글자 크기, 색 변수 이름·값, 시연 시작 문구의 ▶ 제거, ⚠·⏸ 글리프 자리, 금지 문자열 수 1 → 2). 이유를 코드 요약에 적고 단언 수를 유지한다. U28 의미 색 시험의 허용 목록 반복 단언은 대체 단언 둘로 바꾼다(BR376.1). | 코드 요약의 파일별 `expect(` 수 전/후 표 |
| NFR5.373 | 넓히는 겹침 시험(BR374.5)은 새로 고른 범위만 본다. 새 범위는 person 8, 모델 4번, 데이터 중립, shell 변수다. 실측에서 이미 있던 겹침 둘이 나왔지만 이 단위가 만든 것이 아니라 고치지 않는다. 하나는 trace.in-progress 글자 `#006ce0`/`#42b4ff` = 상호작용 파랑이다. 다른 하나는 `#0f141a`가 모드를 가로질러 본문 글자 라이트 = 배지 고정 글자 다크인 것이다. 이 둘은 deferred-backlog 후보로 적는다. | 시험 범위 주석, 코드 요약의 범위 밖 목록 |
| NFR5.372 | 화면 높이 변화는 반올림 규칙(BR372.3) 안에서만 생긴다. U18 카드 규격, U17 간트 묶기, U19 마스터-디테일 구조는 그대로다. | 기존 구조 시험 녹색 |
| NFR9.371 | 새 순수 파일 `tokens.ts`와 정적 시험의 판정 함수 파일은 경로 95% 이상이고, 이 단위의 시험만으로 덮는다. PATH_TARGETS는 51곳 → 53곳이다. 줄 커버리지 80%는 그대로다. | `vitest.config.ts`, verify |
| NFR9.372 | 정적 시험은 표본 글자열 시험으로 스스로를 확인한다. 실패 표본 여섯(두 파일 밖 hex, 13px, `margin: 6px`, `box-shadow`, ⚠, 다른 파일의 `0 6px`)은 각각 한 건씩 걸린다. 통과 표본 다섯(토큰 `var()`, 크기 변수 `calc()`, visual-kit의 `0 6px`, `font: inherit`, `#0` 키 접미사)은 0건이다. | 정적 시험 파일 안의 표본 시험 |
| NFR11.371 | 새 코드는 지금 관행대로 둔다. 시험은 `tests/u37-style-foundation/`, 토큰은 `app-shell/visual/`에 두고, PATH_TARGETS는 손으로 늘린다. ESLint 경계 메시지는 41개 그대로다. 크기 변수는 단위 접두사(`--u4-`)를 쓰고 단위 사이에 공유하지 않는다. | 린트 통과 |
| NFR12.371 | 스타일 가이드 6장 검증(정적·대비·e2e·캡처 표) 가운데 이 단위 몫은 정적 시험과 대비 시험이다. 캡처 표(AC5.1.5·5.2.5·5.3.1)는 Build and Test가 한다. | Build and Test 기록 |

## 3. 걸리지 않는 요구

- NFR6(견고성): 이 단위는 실패 경로를 바꾸지 않는다(지연 분리를 하게 되면 U30 LazyPlace의 실패 자리 규칙을 그대로 쓴다).
- NFR10(비용 통제): 브리핑 단위의 몫이다.
