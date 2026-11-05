# 기능 설계 질문 — U10 공통 시각 부품

> 입력: `inception/units-generation/unit-of-work.md`(U10 책임), `unit-of-work-story-map.md`(US3.2), `inception/user-stories/stories.md`(AC3.2.1·AC3.2.2), `inception/refined-mockups/design-system-mapping.md`(2절 색 범위·토큰·대비 값), `inception/contract-design/contract-summary.md`(C24 시간 규칙, C25 VisualKit, C26 숫자 자리), 설치본 확인: `@cloudscape-design/components` 3.0.1407의 `package.json` `exports`에는 색 토큰 경로가 없다(`internal/generated/styles/tokens.js`는 내보내지 않음). 화면에 쓰이는 CSS 변수 이름에는 버전마다 바뀌는 해시가 붙는다(예: `--color-charts-palette-categorical-1-8gtqk5`).
>
> 이미 정해진 것(묻지 않음): 색 범위와 뜻(design-system-mapping.md 2절), 부품 props(C25), 시간 함수(C24), 날짜 형식은 브라우저 내장 `Intl`만 씀(새 의존 없음), axe 검사를 모든 등급으로 넓히고 드러난 위반은 이 단위에서 고침(risk-and-sequencing-rationale.md).

## Question 1
공통 색 값을 Cloudscape 토큰에서 어떻게 가져올까요?

A. 설치본 토큰의 라이트·다크 값을 우리 색 정의 파일에 옮겨 적고, 우리 CSS 변수(`--atlas-…`, 라이트는 `:root`, 다크는 Cloudscape 다크 모드 class 아래)로 낸다. **시험 하나가 설치본 Cloudscape의 값과 우리 값이 같은지 확인**해, Cloudscape를 올려 값이 바뀌면 바로 드러난다 (추천)
B. 해시가 붙은 Cloudscape CSS 변수 이름을 그대로 쓴다(값이 자동으로 따라오지만, Cloudscape를 올리면 이름이 바뀌어 색이 사라질 수 있음)
X. Other (please specify)

[Answer]: A
