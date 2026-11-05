# 기술 선택과 품질 기준 — U10 공통 시각 부품

> 입력: `construction/u10-visual-kit/functional-design/`(BR80~BR83, 1.6 색 정의 표), `inception/requirements-analysis/requirements.md`(NFR1·NFR3·NFR7·NFR8·NFR9·NFR10·NFR11), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(TypeScript, React 19, Vite, Cloudscape 3.0.1407, Vitest 4개 프로젝트, Playwright + axe), team.md Testing Posture(test-after, 80%·경로별 95%, axe 모든 등급, 기대값 변경 규칙), 이 단위의 `security-requirements.md`.
>
> 묻지 않은 이유: 목표 수치가 요구사항·팀 방식·계약에 이미 있고, 이 단위는 그 값을 받는 라이브러리라 새로 정할 수치가 없다.

## 기술 선택

| 영역 | 선택 | 이유 |
|---|---|---|
| 언어·화면 | 지금 그대로 TypeScript + React 19 + Cloudscape 부품 | 새 의존 없음(NFR10). 부품은 Cloudscape `Box`·`Button`·`Popover`·`Table` 위에 얹는다 |
| 색 | TS 색 정의 목록(단일 출처) + 정적 CSS 파일 `semantic-colors.css`의 `--atlas-…` 변수, 다크는 `body.awsui-dark-mode` | 설치본이 토큰을 공개 경로로 내보내지 않고 CSS 변수 이름에 해시가 붙음(Q1 A). 정적 파일이라 CSP를 넓히지 않음(NFR2.1) |
| 색 값 지키기 | vitest(node)에서 설치본 Cloudscape 테마 CSS를 글자로 읽어 비교(BR80.3 절차), Playwright에서 계산된 변수 확인 | jsdom은 사용자 정의 CSS 변수 계산을 믿을 수 없음(리뷰 지적) |
| SVG 부품 | 직접 SVG(React) | 반원 게이지·스파크라인은 Cloudscape에 없음(design-system-mapping 1절) |
| 날짜 | 브라우저·Node 내장 `Intl.DateTimeFormat`·`Intl.RelativeTimeFormat` | 새 의존 없음, ko·en 모두 지원 |
| 시간 규칙 | 기존 `src/shared/time-rules/segments.ts`에 함수 더함, 시간대 계산은 `Intl.DateTimeFormat(..., { timeZone })`의 부분 값으로 | 기존 모듈 규칙(순수, 시계 없음). 서버·화면 같은 함수(ADR-006) |
| 시험 | Vitest(단위·통합, jsdom은 부품·ARIA만), Playwright + `@axe-core/playwright`(axe 공용 도우미 `tests/e2e/helpers/axe.ts`) | 지금 도구 그대로(team.md) |

## 품질 기준

| ID | 기준 | 확인 방법 |
|---|---|---|
| NFR1.1 | 시간 함수 성능: 메모리에 이미 있는 입력(인텐트 2,000개, 인텐트마다 단계 실행 15개·사건 40개 — 사건 합계 8만 건)으로 `humanWaitIntervals` + `splitByWeeks`(8주)를 인텐트마다 부르는 순수 함수 호출만 잰다(파일 읽기·파싱 제외). 로컬 목표 200ms, CI 판정 한도 400ms(지난 U3 방식의 2배 여유) | 성능 시험(지어낸 고정 시드 데이터) |
| NFR3.1 | 공통 색 대비: 글자 4.5:1, 그래픽 3:1, 라이트(#ffffff)·다크(#161d26) 모두. 종류 배지 바탕-글자 4.5:1 | 대비 시험(BR80.4) |
| NFR3.2 | axe 모든 등급 0건, 라이트·다크. 필터는 공용 도우미 하나로 모음(8개 spec이 씀) | 끝-끝(BR83.4) |
| NFR3.3 | 부품 ARIA: 게이지 `meter` + 이름 + 최소·최대·지금 값, 스파크라인 `img` + 값 전체 `aria-label`, 배지는 기호를 `aria-hidden`으로 두고 글자를 읽음 | 부품 시험(역할·aria 값) |
| NFR3.4 | 색만으로 뜻 전달 금지: 색 정의 표의 뜻은 glyph 또는 글자와 함께(series.value·neutral은 숫자·이름 글자와 함께) | 부품 시험(BR80.2) |
| NFR7.1 | 기존 time-rules 내보내기의 결과는 그대로(새 함수만 더함, `Interval` 타입 내보내기 더함) | 기존 time-rules 시험 무변경 통과 |
| NFR7.2 | 지난 화면은 axe 위반 수정 말고 바뀌지 않는다. 기존 시험 기대값을 바꾸면 이유를 남기고 확인 수를 줄이지 않는다(team.md) | 기존 시험 전부 통과, 코드 요약에 변경 이유 |
| NFR8.1 | 주는 서버 시간대 월요일 0시 시작, 칸은 서버 시간대 벽시계, 서머타임 규칙(BR81.2·81.4) | 시간 함수 시험(서머타임 전환 시간대 벡터) |
| NFR8.2 | 날짜 형식 ko·en, 새 문구(뜻 이름 등)는 ko·en 모두 | 형식 함수 시험, 기존 문구 키 검사(중복·빠짐) |
| NFR9.1 | 줄 커버리지 전체 80% 이상, `src/shared/time-rules/**` 95%(소유자 목록에 u10 포함, BR83.3). VisualKit 폴더는 경로별 기준 대상에 넣지 않는다(화면 부품이라 전체 80% 안에서 관리) | `npm run verify`의 커버리지 |
| NFR9.2 | 단위 범위 시험 실행이 `tests/u10-visual-kit`을 인식(`u\d+`). 이 `vitest.config.ts` 변경(BR83.3)은 U10의 첫 시험 파일보다 먼저 들어간다 — 그 전에는 범위 실행이 time-rules 95%를 걸지 못하기 때문 | 시험 설정 시험. 코드 생성 계획의 첫 단계로 둠 |
| NFR9.3 | VisualKit 폴더는 경로별 기준이 없으므로 전체 80% 안에서 확인한다: U10 범위 실행의 VisualKit 폴더 줄 커버리지를 코드 요약에 적고 80% 미만이면 시험을 더한다 | 단위 범위 실행 커버리지 보고 |
| NFR10.1 | 진입 묶음 한도: 측정 대상은 `index.html`이 처음 불러오는 것 전부 — 진입 JS와 그 정적 가져오기 묶음(`rolldown-runtime` 포함)과 진입 CSS(`semantic-colors.css`가 들어감)의 gzip 합. 기준값은 이 인텐트 시작 때 측정값(진입 JS 431,065바이트 + 지금 정적 묶음·진입 CSS — U10 코드 생성 첫 단계에서 재고 숫자로 적음) + 30,720바이트(30KB)이고, `scripts/check-bundle.mjs`의 상수 하나(`ENTRY_GZIP_LIMIT`)로 둔다. 한도를 넘으면 검사 실패. 기준값은 이 인텐트 안에서 다시 잡지 않는다 | `npm run verify`의 묶음 검사 |
| NFR10.3 | 단위별 몫(안내, 강제 아님): U10 8KB, U11 8KB, U12 6KB, U9 8KB. U13·U14의 새 화면(차트·히트맵 등)은 지연 불러오기 묶음이라 진입 묶음에 더하지 않는다(NFR10 "차트 화면은 나눠 불러옴"). 단위 커밋마다 측정한 진입 크기와 증가분을 코드 요약에 적는다 | 코드 요약 기록, 합계는 NFR10.1 검사 |
| NFR10.2 | 새 실행 의존 0개(`package.json` dependencies 변경 없음) | 코드 리뷰, `npm audit` CI |
| NFR11.2 | 색·카드 같은 공통 부품은 VisualKit 한 곳, 다른 단위는 앱 틀 문으로만 가져다 씀 | ESLint(NFR11.1) |

## Assumptions & Open Questions

- [assumption] NFR10.3의 단위별 나눔(8/8/6/8KB)은 안내값이다. 앞 단위가 덜 쓰면 남은 몫은 뒤 단위로 넘긴다. 합계 30KB는 바꾸지 않는다.
- [assumption] NFR1.1의 데이터 모양(실행 15개, 사건 40개)은 지난 인텐트 실제 기록의 인텐트당 평균에서 잡은 값이다(지난 인텐트 15단계, 감사 기록 수백 줄). U12 NFR 설계에서 실제 측정으로 다시 확인한다.
