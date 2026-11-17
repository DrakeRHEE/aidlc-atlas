# 보안·접근성 설계 — U43 u43-space-status-glossary

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/security-requirements.md`(NFR2.431~2.434, NFR3.431·3.432, NFR4.431, NFR5.431, 검토 반영판), `tech-stack-decisions.md`(NFR11.431)
> - 기능 설계 BR435·BR437
> - 계약 C49·C50·C55
> - 지금 코드
>   - `src/server/http/app.ts`(전역 Host 훅)
>   - `src/server/u11-briefing/anomalies/routes.ts`(`scopeOf`, `no-store`)
>   - `tests/u34-briefing-privacy/fixtures/pack-scan.ts`(사실 묶음 자리·형식 표)
>   - `eslint.config.js`(`u11ServerImportRule`, detect.ts 순수 블록, `u11ScreenBoundary`)
>   - `src/web/app-shell/visual/{HeroMetricCard,MetricCard,DeltaChip}.tsx`

## SD-1. 새 경로 (NFR2.431)

- `routes.ts`에 `GET /anomalies/spaces`를 더한다. `/anomalies`와 같은 플러그인 안이다.
- 쿼리 객체에 키가 하나라도 있으면 400 `bad-request`다(`scopeOf`와 같은 오류 모양).
- 응답은 `reply.header('cache-control', 'no-store')`에 `{ data: { items }, meta }`다. 봉투는 `/anomalies`의 응답(`routes.ts` 61행, `{ data, meta }`)과 같다. `meta`도 같은 함수로 만든다(검토 Major 2). 라우트 시험은 `meta` 필드도 대조한다.
- Host 검사는 `app.ts` 전역 훅이 한다. GET이라 Origin 검사는 없다(기존 규칙).
- 오류는 기존 처리기로 간다. `AnomaliesRetryError` → 409, 그 밖 → 500이다.

## SD-2. 사실 묶음 자리 (NFR2.432)

- `pack-scan.ts`의 자리 표에 `facts[].termId`를 더한다.
- 값 검사는 "용어집 id 여섯 가운데 하나"다. 그 밖의 값이면 위반이다.
- `termId`는 `term-of-source.ts`의 고정 표에서만 온다. 그래서 기록 글자가 들어올 길이 없다.

## SD-3. 글자 그리기 (NFR2.433)

- 풀이·카드 글자는 React 글자 자식으로만 그린다. `react/no-danger` 린트가 지금처럼 막는다.
- 카드의 스페이스 이름·대상 이름은 서버 값 그대로다. U32 목록과 같다.

## SD-4. 경계 (NFR11.431)

| 경계 | 방법 | 메시지 |
|---|---|---|
| `space-status.ts` 순수 | detect.ts 블록의 `files`에 경로를 더한다(시계 금지 선택자) | 기존 메시지 |
| `src/shared/glossary/*` 순수 | 새 블록 하나. `files: ['src/shared/glossary/**/*.ts']`, `Date`·`performance`·`process`·`fetch` 금지, `node:` 가져오기 금지 | 새 메시지 1 |
| 웹에서 `glossary.ts` 가져오기 | `WEB_RESTRICTED_PATTERNS`에 패턴을 더한다(`allowTypeImports: true`). 예외는 `src/web/app-shell/visual/glossary-text.tsx` 하나다. 이 파일은 visual 블록 안에 있는데, 평면 설정은 목록을 합치지 않고 바꿔 끼운다. 그래서 그 파일만을 위한 예외 블록을 맨 뒤에 따로 둔다(검토 Minor). 단추가 쓰는 `TermId` 형은 `src/shared/glossary/glossary.ts`에서 형으로만 가져온다(`import type`) | 새 메시지 1 |
| u11 화면 → u3 파일 금지 | 지금 `u11ScreenBoundary` 그대로. 카드 링크는 직접 인코딩한다(BR435.1) | 그대로 |

경계 메시지 수는 54 → 56(+2)로 어림한다. 코드 생성이 실제 수와 이유를 적는다. 경계 시험은 둘이다. (a) 다른 웹 파일에서 `glossary.ts`를 가져오면 실패, (b) glossary 파일에서 `Date.now()`를 쓰면 실패다.

## SD-5. 펼침의 접근성 (NFR3.432)

```tsx
// GlossaryPopover.tsx (interface sketch)
<Popover triggerType="custom" dismissButton={false} size="small"
  content={<GlossaryBody termId={termId} />}>
  <Button variant="inline-icon" iconName="status-info" ariaLabel={t('glossary.trigger', { name })} />
</Popover>
```

- 접근 이름은 `glossary.trigger`('{name} 풀이' / '{name}: what it means')다. `name`은 부르는 쪽의 보이는 이름이다.
- HeroMetricCard·MetricCard의 `labelAddon`은 `labelId` 스팬 **밖**, 바로 뒤에 그린다. 그래서 카드의 `aria-labelledby`에 단추 글자가 섞이지 않는다.
- 히어로의 불러오는 중·실패 틀에는 `labelAddon`을 넘기지 않는다.
- 열기·닫기·초점 되돌리기는 Cloudscape Popover 기본이다. Enter·Space로 열고, Esc로 닫으면 단추로 돌아온다.
- 히어로 높이는 U38 고정 틀(136px)이다. 단추는 라벨 줄 안의 인라인 아이콘이다(높이 16px, 라벨 줄 높이 안). 높이 시험은 `tests/e2e/u38-shared-components/shared-components.spec.ts` 그대로다. KPI 칸 높이는 U40 판정 그대로다.
- **지렛대 칸.** `LeverageCellFrame`(u10 `boundary.tsx`)이 그린다. 라벨에는 초점을 받는 `labelRef` 스팬이 있다. 단추는 그 스팬 **밖**, 바로 뒤에 둔다. 그래서 초점 이동과 칸의 이름에 단추 글자가 섞이지 않는다(검토 Major 3).
- **감사 가능성 제목.** `GovernanceAssuranceCard.tsx`는 `Header variant="h2"`다. 단추는 제목 글자 안에 넣지 않고 Cloudscape `Header`의 `info` 자리에 둔다. 그 자리는 h2 요소 밖에 그려진다. 그래서 h2의 접근 이름은 '감사 가능성' 그대로다(검토 Major 3). 화면 시험으로 h2 이름이 제목 글자와 같은지 확인한다.

## SD-6. 카드의 접근성 (NFR3.431)

- 머리 구조: `Container` + `Header variant="h2"` '팀 상황'. 카드마다 `Box variant="h3"` 안에 `Link`(스페이스 이름)를 둔다.
- 수 셋은 `Box` 글자 '진행 중 N · 완료 N · 막힘 N'이다. 숫자도 글자다.
- 배지는 U38 엷은 판 `TintedBadge`(심각도 글자 포함)다. 대비는 U38 표의 4.5:1이다.
- 간격은 토큰(`SpaceBetween size="l"`)이다. 대시보드 간격 e2e(컨테이너 사이 ≥ 20px, U39 `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts`)에 팀 상황 컨테이너를 더한다.
- 새 hex·`font-size`·간격 날 값은 없다. U37 정적 시험이 새 파일을 훑는다.

## SD-7. 계약 (NFR5.431)

- `anomalies.ts`에 C49 형(`SpaceStatus`, `SpaceStatusList`)을 더한다.
- `briefings.ts`에 `Fact.termId?`, `BriefingEvidence.termId?`를 더한다.
- `*_REQUIRED_FIELDS`는 그대로다.
- U33·U34 시험에서 판 값(`schemaVersion` 3)과 해시 기대값이 바뀐다. 기대값만 고치고 단언 수는 유지한다.
