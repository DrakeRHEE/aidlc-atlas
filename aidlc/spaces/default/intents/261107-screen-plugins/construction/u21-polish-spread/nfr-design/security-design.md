# 보안 설계 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `nfr-requirements/security-requirements.md`(NFR2.211~213·NFR5.211·NFR11.211), `functional-design/rules.md`(BR131.1·BR131.3).

## 1. 입력 검사 (NFR2.211)

- 새 질의 이름·새 본문·새 경로 모양이 없다. `plugin-spread`는 기존 `/analytics/:kind` 검사를 그대로 받는다:
  - 모르는 종류 → 404(지금 규칙).
  - `from`·`to`가 하나라도 있으면 → 400 `INVALID_INPUT`(`field: 'from'`). 근거는 `src/server/u8-reports-analytics/calc/period.ts`의 `checkPeriodQuery` 116~120행 — `takesPeriod`가 거짓인 종류는 이미 이렇게 거절한다(규칙 확산·조직 비교 선례). **근거 정정(검토 R-4)**: 그 `takesPeriod`는 `PERIOD_ANALYTICS` 상수가 아니라 `src/server/u8-reports-analytics/index.ts` 237행의 `kind === 'bottleneck' || kind === 'quality'` 직접 판정이다. 새 종류를 `ANALYTICS_KINDS`·`AnalyticsData`에 더하면서 **이 식은 건드리지 않으므로** `plugin-spread`는 저절로 기간 없는 쪽에 든다(결과는 400 그대로).
  - `timeZone`이 서버와 다르면 → 400.

## 2. 출력 취급 (NFR2.212~2.213)

- 조직 이름·플러그인 이름은 React 글자 자식으로만 그린다(`dangerouslySetInnerHTML` 없음).
- 로그 무추가: 확산 계산·폭 판정 모두 로그를 내지 않는다(U15~U17 규칙 유지).

## 3. 조회 전용 증명 (NFR5.211)

- 새 파일 읽기 없음 — 확산 입력은 C34 요약뿐이다. **server 시험**으로 확산 요청 전후 샘플 플러그인 폴더·하니스 파일의 SHA-256이 같음을 확인한다(U16·U17과 같은 방식).
- `child_process`·직접 파일 읽기 부재는 기존 ESLint 규칙이 새 파일(`plugin-spread.ts`, `spread/` 폴더)도 덮는다 — 경로 글롭 범위만 확인한다.

## 4. 경계 (NFR11.211)

- 확산 계산은 `src/server/u8-reports-analytics/plugin-spread.ts`(`calc/**` **밖** — 그 폴더의 95% 소유자 목록을 건드리지 않기 위해), 화면은 `src/web/u8-reports-analytics/spread/`, 폭 판정은 `src/web/app-shell/ShellLayout.tsx`, 계약 값은 `src/shared/contracts/reports.ts`.
- U8은 U6의 **문(index)만** 가져온다 — `GovernanceDoor`에 메서드를 더하는 것은 그 경계 안이다. U8→U6 가져오기 규칙은 기존 `lint-boundaries.test.ts`가 이미 확인하므로 **시험을 더하지 않는다**(범위만 확인).

## Assumptions & Open Questions

- 없음.
