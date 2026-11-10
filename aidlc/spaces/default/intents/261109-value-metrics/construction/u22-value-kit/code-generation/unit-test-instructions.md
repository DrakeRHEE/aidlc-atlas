# 단위 시험 안내 — u22-value-kit

## 러너·설정

기존 Vitest 체계 그대로(새 설정 없음): web 프로젝트(jsdom + Testing Library), 커버리지 `@vitest/coverage-v8`. 이 단위의 시험은 전부 `tests/u22-value-kit/web/`에 둔다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run tests/u22-value-kit
```

첫 시험 작성 전에 위 명령이 돌아가는지 확인한다(기존 러너라 브라운필드 검증만 — 시험 0개면 "no tests" 통과 확인).

## 예상 시험 (약 38개)

| 파일 | 내용 | 수 |
|---|---|---|
| delta-format.test.ts | NFR6.221 입력→표기 표 전 행(up/down/none/new·모순·0%·누락·NaN) + state×goodDirection 색 매핑(없으면 중립) | ~14 |
| value-format.test.ts | moneyWhole(USD·KRW·음수 truncate·0·비유한), hoursWithDays(561·24·12·0·음수/NaN, `.0` 제거) | ~10 |
| DeltaChip.test.tsx | 상태 4종 렌더, 색 변수, 기호 aria-hidden, Popover 키보드(Enter/Space/Esc·포커스 복귀), 위험 문자 글자 그대로, ko/en | ~9 |
| EmptyStateKit.test.tsx | 규격 구성(제목+설명+행동), 행동 없음 분기, ✓ 톤, 위험 문자, ko/en | ~5 |

## 커버리지 목표

- 프로젝트 줄 커버리지 80% 바닥과 경로별 95% 기준(PATH_TARGETS — 이 단위가 `delta-format.ts`·`value-format.ts` 2곳을 소유 단위 `u22-value-kit`으로 등재, 목표 100%)은 **Build and Test가 전체 스위트에서 판정**한다. 단위 한정 실행에서 전체 임계값이 다른 단위 소스 때문에 비켜가도 그것은 실패한 시험이 아니다 — 임계값 때문에 비정상 종료할 수 있는 실행은 위 단위 한정 명령(임계값 없이 실행) 하나로 두고 뒤에 이어지는 단계를 두지 않는다.
- 이 단위 소유 2개 경로는 단위 실행에서도 95% 이상이어야 한다(소유 단위 정의 — team.md).

## 모킹·시험 데이터

- 모킹 불필요(순수 함수·props 부품). messages는 실제 ko·en 카탈로그로 렌더.
- 시험 데이터는 전부 지어낸 값(NFR4) — 실측 예시 수치(561h 등)는 공개 문서의 예시라 무방.
