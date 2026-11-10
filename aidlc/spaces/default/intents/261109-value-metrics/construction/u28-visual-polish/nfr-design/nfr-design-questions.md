# NFR 설계 질문 — u28-visual-polish

> 입력: `construction/u28-visual-polish/nfr-requirements/{performance,security}-requirements.md`·`tech-stack-decisions.md`(NFR1.281~NFR11.281, 에이전트 8색 Q1 A), `construction/u28-visual-polish/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C25·C43), 기존 코드·설정(`src/web/app-shell/{messages.ts,visual/*}`, `src/web/u5-cost/{share-colors.ts,charts/donut-slices.ts}`, `vite.config.ts`, `scripts/check-bundle.mjs`, `vitest.config.ts`, `eslint.config.js`).

## Questions

처음에는 없음으로 두었으나 검토 실측으로 아래 Q1을 더했다. 그 밖의 확정 근거: 설계 선택지는 선례가 정해 준다 — 빈 상태 지연 묶음은 U24 B안(부품 + 그 부품 쪽 문구)·U25 칩(오류 경계가 칩만 지움, index.ts 값 재내보내기 제거)과 같은 모양, 여러 화면이 쓰는 지연 부품의 자리는 app-shell(app-shell 문구 접두사 `u1.shell.`), 묶음 등재는 check-bundle의 이름 붙은 묶음 목록(U13·U24·U25), 색 시험은 기존 U10 색 목록 시험과 도우미(`cloudscape-tokens.ts`), 상태 생성은 `page.route` 응답 치환. 에이전트 색 수·기준은 NFR 요구 Q1 A로 요청자가 정했다.

## Q1. 에이전트 색 일부가 다른 고정 의미 색과 눈으로 가깝습니다. 어떻게 할까요? (검토 실측으로 추가)

> **실측(검토, 설치된 테마 값·CIE76, 라이트 기준)**: 고르신 8색은 조건(대비 3:1, 모델 9색과 ΔE ≥ 10, 서로 ΔE ≥ 10)을 모두 지킨다(최소 대비 3.01, 모델과 최소 ΔE 10.76, 서로 10.38). 다만 다른 고정 의미 색과는 가까운 쌍이 있다 — 26번 ↔ 결정 종류 a(답변) ΔE 3.75, 30번 ↔ 결정 종류 RV(리뷰) 4.95, 21번 ↔ 값 계열(`series.value` — 비용 화면의 일별 비용 선) 5.34, 40번 ↔ 플러그인 단계 7.64, 38번 ↔ 컨스트럭션 페이즈 8.57.

A. (추천) 받아들이고 기록한다 — 범위 밖 목록에 수치와 함께 남긴다. — 추천 이유: 가까운 상대 대부분(결정 종류 a·RV, 플러그인 단계, 컨스트럭션 페이즈)은 의사결정·간트 화면에만 나와 비용 화면의 도넛과 한 화면에 함께 나오지 않습니다. 같은 비용 화면에 나오는 값 계열은 선 그래프 하나이고 자기 범례가 붙어 있어 조각과 헷갈릴 위험이 낮습니다. 무엇보다 방금 고르신 "이름 붙은 조각 8개"를 그대로 지킵니다.
B. 같은 화면에 나오는 것만 피한다 — 21번(값 계열과 ΔE 5.34)을 빼고 조건을 지키는 다른 토큰으로 바꾸되, 없으면 7색으로 줄인다(코드 생성이 실측으로 확정). 비용 화면 안의 근접은 사라지지만 조각이 하나 줄 수 있습니다.
C. 모든 고정 의미 색과도 ΔE ≥ 10을 요구한다 — 화면 간 근접까지 없애지만 조각 수가 6색 이하로 더 줄 가능성이 큽니다(실측 필요).
X. Other (please specify)

[Answer]: A

> **대체됨(다시 연 NFR 설계, 2026-11-11)**: 이 질문의 대상이던 첫 조합(범주 21·26·30·32·34·36·38·40)은 코드 생성에서 40번의 값 겹침으로 되돌아왔다. 요청자가 NFR 요구 Q2 A로 조합을 다시 골랐다. 새 조합은 모든 고정 의미 색과 ΔE ≥ 10을 조건으로 했다(실측 최소 10.88). 그래서 위 근접 쌍은 더 없고, 이 답(A — 받아들이고 기록)은 더 이상 적용할 대상이 없다. 이 이력은 지우지 않고 남긴다. 다시 연 이번 단계에서는 새로 물을 질문이 없다. 색 시험의 모양은 NFR3.282 (a)~(e)가 정했고, 나머지 설계(빈 상태 지연 묶음·묶음 몫·경계)는 이 변경과 상관없다.

## Assumptions & Open Questions

- 없음.
