# 보안 요구사항 — U10 공통 시각 부품

> 입력: `construction/u10-visual-kit/functional-design/{entities.md, rules.md, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR2·NFR4·NFR5·NFR6·NFR11), `inception/contract-design/contract-summary.md`(C24·C25·C26), `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`(CSP `default-src 'self'`, 인라인 스타일 허용 없음, `127.0.0.1`만), project.md 금지 규칙(실제 사내 데이터 커밋 금지).
>
> U10은 서버 경로·데이터 요청·저장이 없는 라이브러리다. 그래서 인증·인가·전송 보호는 해당 없음이고, 지킬 것은 "보안 구조를 넓히지 않는 것"이다.

## 요구사항

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.1 | 공통 색은 같은 출처 정적 CSS 파일(`semantic-colors.css`)로만 낸다. 이 파일은 `src/web/main.tsx`에서 기존 Cloudscape 전역 스타일 import 옆에 가져와 진입 CSS(`index.html`의 `<link rel="stylesheet">`)에 들어가게 한다(아직 VisualKit을 쓰는 화면이 없어도 빠지지 않도록). 인라인 `<style>` 주입·`style` 속성으로 색 변수 정의를 만들지 않는다. CSP(`default-src 'self'` 등, `style-src` 없음)는 한 글자도 바꾸지 않는다 | 끝-끝 CSP 위반 수집(기존 `tests/e2e/helpers/csp.ts`) 0건 + 빌드 산출물의 진입 CSS에 `--atlas-` 변수가 있고 라이트·다크에서 계산된 값이 목록과 같음(BR80.5) + `src/server/http/app.ts`의 CSP 머리 시험 그대로 통과 |
| NFR2.2 | VisualKit과 시간 규칙은 데이터를 부르지 않는다(api-client·fetch 없음). 네트워크·파일 접근이 없다 | ESLint(BR83.2: VisualKit은 messages·shell-context만 가져옴, api-client 금지), time-rules는 기존 순수 모듈 규칙 |
| NFR2.3 | 부품은 받은 글자를 React 글자 자식으로만 그린다(`dangerouslySetInnerHTML` 없음, SVG `<text>` 자식). 배지·게이지 이름에 기록 글자가 들어와도 HTML로 해석하지 않는다 | 부품 시험에 `<b>x</b>` 같은 글자를 넣어 그대로 보이는지 확인, ESLint `react/no-danger` |
| NFR4.1 | 시험은 지어낸 값만 쓴다(색 값·시각·이름). 실제 사내 데이터는 시험 데이터로도 넣지 않는다 | 기존 저장소 검사 시험 범위 그대로 |
| NFR5.1 | 이 단위의 코드는 아무 파일에도 쓰지 않는다(시험의 Cloudscape CSS 읽기도 읽기만) | 코드 리뷰, 기존 fs 쓰기 금지 ESLint 규칙(서버 쪽)과 화면 쪽 fs 불가 |
| NFR6.1 | (NFR6 중 이 단위 몫 — 시간 함수·부품의 입력 방어만. 파일 단위 견고성은 U9) 잘못된 입력에 던지지 않는다: 시간 함수는 end ≤ start 구간·빈 배열에 빈 결과, 부품은 모르는 뜻에 neutral + "알 수 없음". 예외: 서버가 정해 넘기는 시간대 이름이 틀리면 던진다(사람·기록 입력이 아니므로, security-design.md 5) | 시간 함수·부품 시험 |
| NFR11.1 | VisualKit 가져오기 방향을 ESLint로 강제한다(router·registry·ShellLayout·api-client 금지). 공통 색의 단일 출처는 TS 목록 하나 | ESLint 경계 시험(기존 경계 린트 시험에 줄 더함), CSS·TS 일치 시험(BR80.5) |

## 위협 메모

| 위협 | 이 단위에서 | 막는 것 |
|---|---|---|
| 스타일 주입으로 CSP 완화 요구 | 색을 런타임에 주입하면 `style-src 'unsafe-inline'`이 필요해진다 | NFR2.1 정적 CSS 파일 |
| 기록 글자를 통한 마크업 주입 | 배지·게이지 글자에 기록 값이 들어올 수 있다(U9) | NFR2.3 글자로만 그림 |
| 공급망(새 패키지) | 차트·색 패키지를 더하고 싶은 유혹 | 새 실행 의존 없음(tech-stack-decisions.md), `npm audit` CI 그대로 |
