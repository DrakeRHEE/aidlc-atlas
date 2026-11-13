# 보안·접근성 요구 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/functional-design/functional-spec.md`(3절 화면 설명, 5절 배지, 7절 상태), `frontend-components.md`(5~7절), `rules.md`(BR381~BR387), `inception/requirements-analysis/requirements.md`(NFR2, NFR3), `inception/contract-design/contract-summary.md`(C61), 확정 팀 관행(Code Style Q7 A — 색·글자 크기·간격은 토큰 파일에서만, 허용 목록 0개는 요청자 승인 없이 늘리지 않음; React 글자 자식만; Testing Posture — axe 등급 상관없이 0건, 라이트·다크), project.md Forbidden(실제 사내 데이터 커밋 금지).

## 1. 보안

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.381 | 새 부품과 바뀐 부품은 글자를 React 글자 자식으로만 그린다. `PageHeader`의 제목·설명, `TintedBadge`·`StatusBadge` 글자, 칩 Popover의 정확한 값 줄, 게이지 글자가 여기에 든다. HTML·마크다운 렌더는 없다(`react/no-danger` 린트). | 린트, 단위 시험(`<b>` 표본이 글자 그대로) |
| NFR2.382 | 화면 설명 8쌍은 고정 문구다. 기록에서 온 글자(인텐트·팀·사람 이름)를 넣지 않는다(Q3 A). 이미 있는 동적 설명(팀 상세의 프로젝트 링크, 사람 화면의 수)은 지금처럼 화면에만 그린다. | 메시지 시험(새 설명 키 8개의 값에 자리 채움 `{…}`이 없음) |
| NFR2.383 | 색·간격·글자 크기 값은 토큰 파일에서만 온다. 엷은 판 hex는 `semantic-colors.css`·색 표 파일에만 있고, `visual-kit.css`·부품은 `var()`만 쓴다. U37 정적 시험의 허용 목록은 빈 배열 그대로다. | U37 정적 스타일 시험 0건, 허용 목록 0개 |
| NFR2.384 | 새 실행 의존이 없다. Cloudscape에 이미 있는 부품(`Header`·`Button`·`Popover`·`Table`)만 쓴다. | `package.json` 실행 의존 수 그대로 |
| NFR2.385 | 시험·데모에 실제 사내 데이터를 쓰지 않는다. 대비 시험 표본은 굳힌 hex이고, e2e는 샘플 모드다. | 검토 |
| NFR2.386 | 서버, CSP, 127.0.0.1 바인딩, Host·Origin 검사, 읽기 전용은 바뀌지 않는다. 이 단위는 웹 부품만 고치고 인라인 스크립트·인라인 이벤트 글자를 더하지 않는다. | 기존 CSP e2e(`tests/e2e/helpers/csp.ts`를 쓰는 명세)와 서버 시험 녹색 |

## 2. 접근성

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR3.381 | 15개 경로 화면 모두 axe 위반이 등급과 상관없이 0건이다(라이트·다크). 화면마다 h1은 하나다. 불러오는 중·오류 상태에서도 그렇다(BR381.2). | e2e axe(15개 × 두 테마), h1 수 시험 |
| NFR3.382 | 엷은 판 위 글자 대비는 4.5:1 이상이다(라이트·다크, 모든 의미). 판 색은 sRGB로 컨테이너 배경 위 14%다. 잰 최솟값은 시험 기대값으로 내림해 굳히고 낮추지 않는다. 채움 종류 배지(R·D)의 글자 대비도 4.5:1 이상이다. 지금 값(라이트 흰 글자 on `#780d35`·`#4a238b`, 다크 `#0f141a` on `#ffdfe8`·`#efe2ff`)은 NFR 설계에서 재서 내림한 최솟값으로 굳힌다. 못 미치는 쌍이 나오면 이 단위가 그 글자 색을 같은 방법(BR385.3)으로 다시 고른다. | 대비 시험(server) |
| NFR3.383 | 그래픽 대비 3:1이 그대로다. 스파크라인 선, 게이지 막대 채움, 점선 테두리(`trace.cannot-judge`)가 대상이다. 엷은 판 자체는 글자가 뜻을 전하므로 그래픽 대비 대상이 아니다. | 대비 시험 |
| NFR3.384 | 키보드: 스파크라인은 Tab으로 포커스되고 포커스 테두리(2px `--atlas-focus-ring`)가 보이며, 이때 모든 점이 보인다. TableViewToggle은 Enter·Space로 바뀌고 초점은 버튼에 남는다. 칩 정보 아이콘 Popover는 Enter로 열리고 Esc로 닫힌다(지금 동작). | 단위 시험 + e2e |
| NFR3.385 | 화면 읽기: 칩은 상태 말이 늘 읽힌다(크게 포함). 게이지 칸은 이름 있는 meter다. 이름은 지금 ProgressBar의 `ariaLabel`과 같은 글자이고(열 이름 + 그 줄의 인텐트 이름, 화면에 이미 보이는 글자), React 속성으로만 넣는다. 빈 칸 "—"는 "값 없음"으로 읽힌다. 히어로 카드의 의미 줄은 `aria-describedby`로 읽힌다. TableViewToggle은 바뀐 뒤 `aria-live` 한 줄로 알린다. | 단위 시험: `getByRole('meter', { name: … })`가 줄마다 하나, 이름 없는 meter 0건, 칩 접근 이름에 상태 말, "—" 칸의 시각 숨김 글자, 카드 `aria-describedby`가 의미 글자를 가리킴 |
| NFR3.387 | h1 하나는 불러오는 중·오류 상태에서도 지켜진다. 시험은 두 화면을 가짜 상태로 만든다. 추적 목록의 목록 요청 실패(오류 줄만 남는 상태)와 인텐트 목록의 불러오는 중이다. | 화면 시험: 두 상태에서 `getAllByRole('heading', { level: 1 })` 길이 1 |
| NFR3.386 | 색만으로 뜻을 전하지 않는다. 배지 무게가 달라도 글자가 같이 있고, 칩 색에는 화살표와 말이 함께 있다(지금 규칙 그대로). | 단위 시험 |
