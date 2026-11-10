# 논리 구성 — u22-value-kit

> 입력: `construction/u22-value-kit/nfr-requirements/{security-requirements,tech-stack-decisions}.md`, `construction/u22-value-kit/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C43 — props 모양), codekb `component-inventory.md`(visual-kit 구조).
>
> 전부 `src/web/app-shell/visual/`(visual-kit, C25) 안의 추가다. 파일 구획의 원칙: **표기·색 계산은 순수 파일로 분리**(PATH_TARGETS 등재 대상 — NFR9.221), 부품(tsx)은 그 함수를 그리기만.

| 구획 | 성격 | 책임 | 비고 |
|---|---|---|---|
| `delta-format.ts` (신설) | 순수 | pct 반올림·절댓값·부호 접두, state→표기 문구 키, state×goodDirection→색 변수 선택 — NFR6.221 입력→표기 표의 전 분기 | PATH_TARGETS 등재(95%+, 목표 100%), **소유 단위 `u22-value-kit` 명기**(소유 목록 없으면 단위 범위 실행에서 기준 누락 — 검토 R-03) |
| `DeltaChip.tsx` (신설) | 부품 | delta-format 결과를 그리기 + 정보 아이콘 Popover(단서) | 로직 없음 — 표기는 전부 delta-format |
| `value-format.ts` (신설) | 순수 | `moneyWhole`(통화 소수 자릿수 표, truncate)·`hoursWithDays`(÷24, half-up 1자리, `.0` 제거) | PATH_TARGETS 등재(소유 단위 `u22-value-kit`). 기존 날짜 형식 파일은 불변(NFR7.221) |
| `EmptyStateKit.tsx` (신설) | 부품 | 제목+설명+행동 규격, positive ✓ 톤 변형 | Cloudscape Box 조합 |
| `colors.ts` (변경) | 기존 | `--atlas-g-delta-good/-bad/-neutral` 3종을 `SEMANTIC_MEANINGS`에 등재(의미·토큰 바인딩) | U28이 같은 파일을 승격 작업에서 만짐 — 직렬이라 충돌 없음 |
| `semantic-colors.css` (변경) | 기존 | 같은 3종의 라이트(`:root`)·다크(`body.awsui-dark-mode`) 값 추가 — **colors.ts와 쌍으로**(기존 동등성 시험 BR80.3·대비 시험 BR80.4가 두 파일 일치를 검사 — 검토 R-01) | css와 ts 둘 다 바꿔야 기존 시험이 통과 |
| `messages` (변경) | 기존 | 상태 문구 4종(ko·en)·일 단위·빈 상태 공통 문구 키 | NFR8.221 |
| `index.ts` (변경) | 기존 | 새 부품·함수 export | 기존 export 불변 |

- 실패 영역(blast radius): 전부 표시 계층 — 서버·저장에 닿지 않아 장애 반경이 렌더 한 화면으로 한정된다.
- 서비스 격리·복원력·확장 패턴: 해당 없음(단일 프로세스 내 순수 부품 — kind: library).

## Assumptions & Open Questions

- [assumption] 파일 이름은 코드 계획에서 기존 visual-kit 명명과 맞춰 최종 확정한다 — 구획(순수 2 + 부품 2 + 기존 3 변경)과 책임 배분은 이 문서가 고정한다.
