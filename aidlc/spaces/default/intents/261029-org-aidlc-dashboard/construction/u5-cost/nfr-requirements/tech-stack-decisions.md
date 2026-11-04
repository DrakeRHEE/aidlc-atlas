# 기술 스택 결정 — U5 비용

> 입력: U1 `tech-stack-decisions.md`(앱 전체 스택), U2~U4 `tech-stack-decisions.md`, `construction/u5-cost/functional-design/`(rules.md BR39, BR41, BR43.1), 이 단계의 다른 요구 문서.
>
> 앱 전체 스택은 그대로이고 **새 의존은 없다**. 정할 것이 기존 스택 안의 선택뿐이라 이 단계의 질문 파일은 두지 않았다.

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| 금액 | 센트 정수(`number`의 안전한 정수 범위 안)와 글자 ↔ 센트 변환 함수 | FR8.5, NFR6.42. 안전 범위는 입력 상한(한 단계 10^10 센트)과 합산 때 `Number.isSafeInteger` 검사로 강제한다(NFR6.47) | 부동소수 덧셈: 0.1 + 0.2 오차. 십진수 라이브러리: 새 의존, 정수로 충분 |
| 비중 막대 | 직접 만든 가로 막대(Cloudscape `Table` 한 줄마다 이름·금액·비율 열 + CSS 막대) | 금액·비율 글자를 막대 옆에 늘 보여야 하고(AC3.4.2) 표로도 읽혀야 함(NFR7.12) | Cloudscape `BarChart`·`PieChart`: 값이 마우스 올림 상세에 숨고, 색 구분에 기댐 |
| 기간 날짜 | `Intl.DateTimeFormat(…, { timeZone })`로 UTC 시각을 날짜로. 변환기는 요청(묶음)당 하나를 만들어 재사용한다. 시간대·현재 시각은 함수 인자로 주입 | NFR8.5, U1·U4와 같은 방식. 변환기를 매번 만들면 4,000번 변환이 느려진다 | 날짜 라이브러리: 새 의존 |
| 기간 고르기 화면 | Cloudscape `SegmentedControl`(전체·이번 달·지난 달·올해·직접) + `DateRangePicker`(직접 고르기, 절대 날짜만) | U1 결정 안의 구성 요소 | 날짜 입력 두 칸만: 키보드·검사 직접 만들어야 함 |
| 범위 고르기 | Cloudscape `Select` 셋(조직 → 프로젝트 → 팀), 목록은 U3 C2 경로 | 기존 API 재사용 | 트리: 비용 화면에는 과함 |
| 서버 | Fastify 라우트(U1 틀) + U5 폴더의 순수 함수 묶음(`ledger/`) | U1~U4와 같음 | — |

## 경계 규칙 (U1~U4에 더함)

- 비용 필드 해석·금액 계산은 `src/server/u5-cost/ledger/`에만(NFR11.7). 라우트·등록은 `src/server/u5-cost/`.
- 계층은 U3 C11 창구(`u3-hierarchy-people/directory.ts`)로만 묻는다(U3 린트 규칙).
- `src/server/u5-cost/**`에서 `node:fs`·네트워크 import 금지(NFR5.7).

## Assumptions & Open Questions

None.
