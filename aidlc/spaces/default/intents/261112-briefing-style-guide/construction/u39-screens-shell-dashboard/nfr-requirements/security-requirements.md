# 보안·접근성 요구 — U39 u39-screens-shell-dashboard

> 입력: `construction/u39-screens-shell-dashboard/functional-design/{functional-spec,rules,frontend-components}.md`(고친 판), `inception/requirements-analysis/requirements.md`(NFR2, NFR3), 확정 팀 관행(React 글자 자식만, 색·간격은 토큰 파일에서만, axe 등급 상관없이 0건·라이트·다크, 127.0.0.1·Host·Origin·CSP 그대로), project.md Forbidden(실제 사내 데이터 커밋 금지).

## 1. 보안

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.391 | 모든 글자는 React 글자 자식이다. 새 문구는 고정 문구이고, 자리 채움은 개수(`{count}`)뿐이다. 기록에서 온 글자(인텐트·단계·사람 이름)는 지금처럼 글자로만 그린다. | 문구 시험(새 7쌍, 자리 채움은 `{count}`만), `react/no-danger` 린트 |
| NFR2.392 | 브라우저 저장소에 남는 것은 키 `atlas.sampleNotice.dismissed`와 값 `'1'`뿐이다. 기록·사람·경로·모드 값을 저장하지 않는다. 기존 키 규칙(U19의 `atlas.role` 금지)을 지킨다. | 화면 시험(쓴 키·값), U19 정적 시험 그대로 |
| NFR2.393 | 서버, API, CSP, 127.0.0.1 바인딩, Host·Origin 검사는 바뀌지 않는다. 새 경로·설정 부분이 없다(Q1 A). 새 실행 의존이 없다. | 기존 시험 녹색, `package.json` 그대로 |
| NFR2.394 | 새 색·간격·글자 크기 값이 없다. 상단 표시줄 정보 단추는 띠 토큰(`--atlas-shell-text`, `--atlas-shell-focus`)만 쓴다. 절감 금액은 metric 글자 토큰이다. U37 정적 스타일 시험 0건, 허용 목록 빈 배열 그대로다. | 정적 스타일 시험, U37 새 색 시험 |
| NFR2.395 | 시험 표본에는 데모 데이터와 지어낸 응답(`page.route`)만 쓴다. | 검토 |

## 2. 접근성

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR3.391 | axe 위반이 등급과 상관없이 0건이다(라이트·다크). 대상 상태는 다섯 묶음이다. (1) 넓은 표시줄 + 대시보드 1440px + inline Alert 보임(샘플 + self). (2) 좁은 표시줄(1000px) + 설정 메뉴 열림 + [설정] 개수 배지 + 전환 실패. (3) 정보 Popover 열림. (4) 히어로 표 보기 + 자세한 숫자 펼침. (5) 본문 911px 이하로 쌓인 대시보드. 샘플 안내 상태는 `/demo/featured`를 `targets.mode: 'demo'`·`selfIncluded: true`로 가짜 응답해 만든다(e2e 서버는 `ATLAS_DEMO_SELF=off`). 전환 실패·읽지 못한 기록·실제 모드는 `/status` 가짜 응답으로 만든다(NFR9.392). | e2e axe(5묶음 × 두 테마) |
| NFR3.392 | 키보드만으로 다음을 쓴다. 좁은 메뉴의 "실제 데이터"·"읽지 못한 기록" 항목, 정보 단추(Enter로 열기, Escape로 닫기), Alert 닫기, 히어로 표로 보기 전환, 자세한 숫자 펼침, 조직 탐색 링크다. 닫은 뒤와 전환 뒤의 포커스 위치는 규칙대로다(Alert → 본문 h1, 전환 → 단추에 남음). | e2e(키보드), 화면 시험(포커스) |
| NFR3.393 | 상단 표시줄의 포커스 윤곽은 라이트·다크 모두 어두운 띠 위에서 보인다. 새 정보 단추는 다른 상단 조작과 같은 윤곽이다. 아이콘과 윤곽의 대비는 그래픽 3:1 이상이다. | 대비 시험(띠 토큰 쌍, U37 대비 시험 방식), e2e(포커스 상태 스크린 비교 없이 계산 스타일 확인) |
| NFR3.394 | 제목 순서: 페이지 h1은 하나다. 히어로 h2는 시각 숨김으로 남아 section 이름이 된다. heading-order 위반 0건이다. | axe, 화면 시험(h1 수 1, h2 접근 이름) |
| NFR3.395 | 이름 없는 조작이 없다. 정보 단추는 "샘플 안내 보기"다. Popover는 닫기 단추를 그리지 않는다(`dismissButton={false}`, U3 `Evidence` 선례). Escape와 바깥 누름으로 닫힌다. Alert 닫기는 `u1.shell.error.dismiss`다. [설정]은 읽지 못한 기록이 있으면 개수가 든 이름이다. 줄임표로 줄어든 글자는 전체 글자를 접근 이름에 남긴다. | 화면 시험, axe |
| NFR3.396 | inline Alert는 화면을 불러올 때 화면 읽기로 알리지 않는다(알림 역할 없음). 지금 Flashbar는 알림 역할(`status`)이라 불러올 때 읽혔다. 바꾸는 이유는 두 가지다. 안내는 본문 맨 위에 늘 보이는 정보이고, 화면을 옮길 때마다 되풀이해 읽히지 않는 것이 P5(조용한 기본)의 뜻이기 때문이다. 상단 표시줄 정보 단추로 언제든 다시 열 수 있다. | 화면 시험(Alert에 `role="status"`·`aria-live` 없음) |
