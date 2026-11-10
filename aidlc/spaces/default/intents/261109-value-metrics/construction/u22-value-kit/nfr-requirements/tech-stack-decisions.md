# 기술 선택 — u22-value-kit

> 입력: codekb `technology-stack.md`, `construction/u22-value-kit/functional-design/functional-spec.md`, `inception/requirements-analysis/requirements.md`(NFR10), `inception/contract-design/contract-summary.md`(C43).

**새 기술 선택 없음** — 기존 스택을 그대로 쓴다. 근거:

| 영역 | 선택 | 근거 |
|---|---|---|
| 언어·프레임워크 | TypeScript + React (기존) | visual-kit의 기존 부품(MetricCard·배지)과 같은 체계 — 새 선택지가 없음 |
| 디자인 토큰·색 | Cloudscape 토큰 + 기존 `--atlas-g-*` CSS 변수 체계 | FR9.3 제약(토큰 밖 금지), 델타 변수 3종은 C43이 이름 고정 |
| 펼침(팝오버) | Cloudscape Popover (기존 의존) | 새 의존 금지(NFR10) — 기존 컴포넌트 재사용, 키보드·포커스 동작 내장 |
| 형식 함수 | visual-kit 내 순수 TS 함수 (Intl 등 표준 API) | 실행 의존 추가 없이 통화·숫자 형식 가능 |
| 시험 | Vitest + jsdom + Testing Library (기존) | 부품·순수 함수 단위 시험 체계 그대로 |

결정이라 할 것은 "아무것도 새로 들이지 않는다"이며, 이는 NFR10(새 실행 의존·차트 라이브러리·폰트 금지)의 직접 귀결이다. `package.json`·`package-lock.json` 불변이 이 단위의 검증 항목이다.

## Assumptions & Open Questions

- 없음.
