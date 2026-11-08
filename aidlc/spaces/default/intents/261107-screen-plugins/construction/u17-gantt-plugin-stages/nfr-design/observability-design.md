# 관측 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `nfr-requirements/observability-requirements.md`(NFR3.171~173·NFR6.175·NFR8.171), team.md Deployment(로컬 실행만).

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 서버 로그 | 변경 없음 | 귀속은 로그를 더하지 않는다 |
| 화면 오류 | 기존 콘솔 오류 0건 검사(끝-끝) | 묶음 접기·펼치기·배지 포함(NFR6.175) |
| 간트 요청 실패 | 탭 안 오류 알림 + 다시 시도(불변) | 묶음과 무관 |
| 접근성 | e2e axe 라이트·다크 × {모두 펼침, 한 묶음 접힘, 모두 접힘} | 등급 무관 0건 |
| 묶음 머리 조작(NFR3.172) | 웹 시험 | 머리는 버튼이고 `aria-expanded`·`aria-controls`를 가지며 클릭·Enter·Space로 조작된다. 접힌 묶음의 행은 접근성 트리에서도 빠진다. 지난 막대 키보드 조작(화살표·Home·End·Escape)은 그대로다 |
| 색 대비 | 기존 `tests/u10-visual-kit/server/semantic-colors.test.ts` | 아래 "플러그인 색 토큰" 절의 목록대로 함께 고쳐야 그 시험이 통과한다(검토 M-2) |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱 |

## 플러그인 색 토큰 (NFR3.173, 검토 M-2)

새 의미를 하나 더하면 다음을 **함께** 고쳐야 한다(한 곳만 고치면 기존 시험이 깨진다):

| 고칠 것 | 내용 |
|---|---|
| `src/web/app-shell/visual/colors.ts` | `SEMANTIC_MEANINGS`에 `'plugin.stage'` 추가, `ColorRange`에 `'plugin'` 추가, `row('plugin.stage', 'plugin', 'colorChartsPaletteCategorical10', 'colorTextBodyDefault', '⬢')` 한 줄. 그래픽 토큰은 **어느 행도 쓰지 않는 값**이어야 한다("한 범위 한 토큰" 단언) — Categorical10(`#a84401` / `#f89256`)은 지금 쓰이지 않고 대비가 라이트 6.01·다크 7.46으로 3:1을 넘는다(페이즈의 파랑·분홍·청록·보라와도 구별된다) |
| `src/web/app-shell/visual/semantic-colors.css` | `:root`(라이트)와 `body.awsui-dark-mode`(다크) **두 블록**에 `--atlas-g-plugin-stage`·`--atlas-t-plugin-stage`를 `ALL_THEME_VALUES`와 같은 순서·같은 값으로 추가 |
| `src/web/app-shell/visual/messages.ts` | `u10.visual.meaning.plugin.stage`의 ko·en 이름 추가(`SHELL_MESSAGES`에 들어가야 한다) |
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | 의미 개수 단언 `toBe(27)` → `toBe(28)` — **값만 바꿈**(코드 요약에 이유 기록). 3:1·4.5:1·CSS 일치·한 범위 한 토큰·ko·en·글리프 검사는 새 행에 자동으로 적용되므로 "기존 색과 다름" 단언은 **따로 더하지 않는다**(기존 단언과 겹침) |

## 문구 (NFR8.171)

- 새 키 ko·en: 배지 `<플러그인> 플러그인이 추가한 단계`, `(지금 꺼짐)`, `[모두 접기]`/`[모두 펼치기]`, 묶음 머리의 `(n)`·`경과 x h`.
- **재사용(새 키 없음)**: 다섯 페이즈 라벨과 "기타" 라벨은 `src/web/app-shell/visual/messages.ts`의 기존 값을 쓴다.

## Assumptions & Open Questions

- 없음.
