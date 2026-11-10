# 보안·품질 설계 — u22-value-kit

> 입력: `construction/u22-value-kit/nfr-requirements/security-requirements.md`(NFR2.221~NFR11.221 + 입력→표기 표)·`tech-stack-decisions.md`, `construction/u22-value-kit/functional-design/{functional-spec,rules}.md`, `inception/contract-design/contract-summary.md`(C43), `inception/domain-design/components.md`(visual-kit 경계).

## 렌더 주입 방어 (NFR2.221)

- 모든 외부 문자열(noteText·title·description·periodLabel)은 JSX 글자 자식으로만 흘러간다 — `dangerouslySetInnerHTML`·HTML 파싱 경로를 두지 않는다. 설계상 문자열은 "받아서 그대로 놓는" 단방향이며 변환은 형식 함수(숫자 입력)뿐이다.
- 위험 문자 시험(스크립트 태그 문자열이 글자 그대로 보임)을 각 부품 단위 시험에 둔다.

## 무부작용 경계 (NFR2.222·NFR11.221)

- 부품·함수는 props 입력 → JSX/문자열 출력의 순수 구조다. fetch·저장·전역 변경 없음. 기존 ESLint 경계(visual-kit은 messages·shell-context만 import — BR83.2)가 이미 강제하며 새 규칙은 더하지 않는다.
- 형식 함수는 시계·로케일 전역을 읽지 않는다 — 로케일은 messages 컨텍스트에서 인자로 받는다(NFR8.221).

## 견고성 설계 (NFR6.221)

- 경계 입력은 NFR 요구의 **입력→표기 표**가 기대값 전부다. 설계 원칙: **던지지 않고, 모르면 생략**(백분율 생략·병기 생략·빈 문자열) — 조각 생략은 호출 화면의 기존 패턴(NFR6)과 맞물린다.
- pct 처리 순서(칩 내부): 유한성 검사 → 절댓값 → half-up 정수 반올림 → state 부호 접두. 분기들이 한 순수 함수에 모여 시험 한 벌로 덮인다.

## 접근성 설계 (NFR3.221~222)

- 기호(▲▼—·✓)는 `aria-hidden` 장식, 뜻은 글자가 전달. Popover는 Cloudscape 내장 포커스 관리(Trigger 복귀·Esc)를 그대로 쓴다 — 자체 포커스 코드 금지.
- 색은 `--atlas-g-delta-good/-bad/-neutral` 변수만 참조(BR204.1) — 값은 colors.ts(SEMANTIC_MEANINGS)와 semantic-colors.css 쌍으로 바인딩. 대비 검증은 두 겹(검토 R-02): **기존 BR80.4 단위 시험**(새 3종이 자동 포함 — 1차)과 U24·U25 e2e axe(화면 수준, 라이트·다크 — 2차).

## 품질 게이트 연결 (NFR9.221·NFR10.221)

- 새 순수 파일은 PATH_TARGETS 등재(95%+, 선례 100%) — 파일 구획은 `logical-components.md`.
- verify의 번들 검사 실측값과 잔여 여유를 code-summary에 기록 — 초과 시 이 단위 안에서 지연 분리.

## Assumptions & Open Questions

- 없음.
