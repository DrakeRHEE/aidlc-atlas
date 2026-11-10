# 발견한 강제 규칙

> 인텐트 `261109-value-metrics`, 2026-11-09, 기준 커밋 `4311326`. 두 부분으로 적는다: (1) 저장소의 설정·스크립트가 **도구로 직접 강제하는 규칙**(승격 대상이 아니라 현황 확인 — 근거는 `evidence.md` 2절), (2) 사람이 직접 말한 강제 조건(`## Mandated` / `## Forbidden` — project.md 승격 형식 그대로, 중복 승격되지 않도록 글자 그대로 다시 적음). 면담은 하지 않았다: 이 팀은 두 인텐트째 같은 실천으로 일하고 있고 바꾸자는 요청이 없어, 확인된 그대로 기록한다.

## 1. 저장소가 도구로 강제하는 규칙 (2026-11-09 현황)

| 규칙 | 강제 장치 | 확인한 값 |
|---|---|---|
| 모듈 경계·읽기 전용·보안 구조 규칙 | `eslint.config.js`의 `no-restricted-imports`/`no-restricted-syntax` | 경계 **메시지 34개**(`message:` 개수로 확인; 코드 지식 기반 `code-quality-assessment.md`도 34개 — U18이 1개 추가). 위반은 `npm run lint` 실패 → verify 실패 |
| 줄 커버리지 바닥 | `vitest.config.ts` `thresholds: { lines: 80, ... }` | 전체 80% |
| 경로별 커버리지 | `vitest.config.ts` `PATH_TARGETS` → `pathTargets()`가 각 경로에 `lines: 95` 부여 | **32곳**(배열 항목 수 세어 확인; 직전 22 → 32). 소유 단위 목록(`owners`)으로 단위-범위 실행에서도 강제 |
| 시험 프로젝트 구성 | `vitest.config.ts` `projects` | `server`·`git`·`memory`·`web`·`perf` 분리. **perf는 시간 시험 4파일을 `fileParallelism: false`로 한 번에 하나씩**(`sequence: { groupOrder: 1 }`, 다른 프로젝트 뒤에) — 제한 값은 그대로 두고 측정만 안정화 |
| 묶음 크기 한도 | `scripts/check-bundle.mjs` | 진입 `ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = **709,610B** gzip. 지연 청크 한도: 일반 `LIMIT_BYTES` 150KiB, `cost-charts` 150KiB, `report-charts` 10,905B(7,270×1.5), `explorer-panel` 30,720B, `governance-plugins` 61,440B, `plugin-spread` 4,096B. 초과는 verify 실패 |
| 커밋 전 검사 구성 | `package.json` `verify` | `lint`(eslint + `prettier --check`) → `typecheck`(server·web·루트 tsconfig 3벌) → `demo:audit:check` → `test`(`vitest run --coverage`) → `test:e2e`(Playwright) → `check:bundle` |
| 푸시 뒤 재검사 | `.github/workflows/ci.yml` | `main` 푸시·수동 실행에서 같은 `npm run verify`를 **Node 22·24** 매트릭스로, 별도 작업으로 `npm run audit`(= `npm audit --audit-level=high`). 배포 작업 없음 |
| 형식 | `.prettierrc` | `singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi: true` — `prettier --check`로 강제 |
| 끝-끝 실행 환경 | `playwright.config.ts` | chromium 하나, `workers: 1`, `retries: 0`, CI에서 `forbidOnly`, 실제 빌드를 `127.0.0.1`에 띄움(`ATLAS_DEMO_SELF=off`), 콘솔 감시가 필요한 명세는 `test.use({ channel: 'chromium' })` |
| 접근성·콘솔 청결 | `tests/e2e/helpers/axe.ts`·`problems.ts` | 모든 화면 명세가 axe 위반 0건(등급 무관, 라이트·다크)과 `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx) 0건을 단언 |

## 2. 이번 인텐트와 특히 맞닿는 것

- **기존 숫자 의미·API 응답 모양 불변(NFR7 패턴)**: 인텐트 설명이 "기존 지표의 의미·계산 규칙·API 응답 모양은 바꾸지 않는다 — 파생 지표는 **새 필드·새 API로만** 더한다"고 못 박았다. 직전 인텐트들이 이미 같은 패턴으로 일했고(U16의 바이트 동일성 회귀 시험, U17의 "/events·/outputs stay byte-identical", U20의 선택 필드 추가), 기존 시험이 응답 모양을 정확 키 단언으로 지키고 있어 어기면 시험이 깨진다. 이것은 팀 규칙 승격 대상이 아니라 이번 인텐트의 요구사항(Requirements Analysis)에서 다룰 제약이다(직전 Q7의 결정 패턴과 같음).
- **경계 폴더 강제 현황**: 파생 지표 계산이 닿을 네 경계가 모두 린트로 강제되고 있다 — `src/server/record-reader/`(밖에서는 `index.ts`만 가져옴 NFR11.1, 안에서 fs는 `safe-fs.ts`만 NFR5.1, 읽기 전용), `src/shared/time-rules/`(`index.ts`만, C12·NFR11.5), `src/server/u5-cost/ledger/`(시계 금지 NFR8.5, 런타임 RegExp 금지), `src/server/u6-governance/rules/`(+ `adoption/`, 시계 금지 NFR2.34). 이번 인텐트의 새 파생 지표 계산(지렛대·절감 추정·보증)도 이 경계 안(또는 직전 인텐트의 `plugin-spread.ts`·`judge.ts`처럼 경계 규칙을 따르는 순수 파일)으로 들어가야 린트를 통과한다.
- **진입 묶음 여유 6,220B**: 대시보드 히어로·설정·카드 등 진입에서 정적으로 닿는 화면을 바꾸면 이 여유 안이어야 하고, 넘으면 직전 인텐트처럼 지연 청크 분리가 필요하다.

## Mandated

None.

## Forbidden

- NEVER 실제 사내(회사) 데이터는 절대 저장소에 커밋하지 않는다. 테스트·시연·예시 데이터를 포함해 저장소에 들어가는 데이터는 데모 데이터만 쓴다. (Q10)

## Assumptions & Open Questions

- [assumption] 1절의 규칙들은 도구가 강제하므로 team.md/project.md로 승격할 필요가 없다고 봤다(org.md "린터가 이미 다루는 것은 따로 제안하지 않는다"). 승격 후보로 새로 더할 사람-발화 규칙은 이번 확인에서 나오지 않았다.
- [assumption] "파생 지표는 새 필드·새 API로만"은 요청자가 인텐트 설명에 쓴 이번 인텐트의 제약이므로, 직전 Q7의 결정과 같은 방식으로 프로젝트 Forbidden에 올리지 않고 요구사항에서 다룬다고 기록했다. 요청자가 영구 규칙으로 올리길 원하면 확정 게이트에서 바꿀 수 있다.
