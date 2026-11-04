# 단위 시험 안내 — U4 의사결정과 시간

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u4-decisions-time/infrastructure-design/cicd-pipeline.md`(Vitest include·경로 기준, 끝-끝·묶음 크기·고정 입력 규칙), `construction/u4-decisions-time/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U4 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u4-decisions-time/server/**/*.test.ts`(memory 제외), `tests/u4-decisions-time/web/**/*.test.ts`(DOM 없는 화면 쪽 순수 함수)
  - `memory`: `tests/u4-decisions-time/server/memory/**/*.test.ts`(`--expose-gc`)
  - `web`: `tests/u4-decisions-time/web/**/*.test.tsx`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u4-decisions-time/**`.
- 새 실행 의존: `react-markdown`, `remark-gfm`(Step 1에서 설치). 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U4 경로만):

   ```bash
   npx vitest run tests/u4-decisions-time
   ```

2. 끝-끝 시험(인텐트 상세, 그래프, 찾기, 산출물, 마크다운 안전, 접근성):

   ```bash
   npx playwright test tests/e2e/u4-decisions-time
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u4-decisions-time --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 빈 시험 하나로 돌아가는지 확인한다.

이 단위는 U2 record-reader, U3 C11, U1·U3 화면 링크와 그 시험을 고치므로, 코드 생성 끝에 `npm run verify`(묶음 크기 검사 포함)로 전체를 확인한다(Step 14). 그 명령은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts` `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- **이 단위의 경로 목표**: `src/shared/time-rules/**` 줄 커버리지 95% 이상(`thresholds`의 글롭 키). 3번 명령이 이 경로 목표를 판정한다.
- 3번은 U4 시험만 돌리므로 U1~U3 파일이 덜 덮여 전체 기준만으로 실패할 수 있다. 시험이 모두 통과했는데 전체 기준만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 이벤트·실행·시간 시험은 파일을 읽지 않고 `fixtures/timeline-builder.ts`·`synth-timeline.ts`가 만든 스냅샷 인텐트 객체와 `fixtures/real-shape/`의 고정 감사 기록 조각을 쓴다. 고정 조각은 실제 형식을 줄인 **지어낸 값**이다(실제 기록 내용은 옮기지 않음).
- **사람 연결**: `buildTimeline`에는 동기 `resolve` 함수를 넘긴다(시험용 표). 색인·경합 시험은 실제 U3 `peopleView`(임시 데이터 폴더의 실제 `AppSettings`)를 쓰고, 매핑표 저장을 `peopleView` 직후에 끼워 넣는다.
- **기록 읽기 넓히기·산출물 열기**: 시험마다 임시 폴더에 워크스페이스·상태 파일·감사 기록·산출물·source-manifest·심볼릭 링크를 실제 파일로 만든다.
- **시간**: 시간 규칙은 now를 인자로 넘긴다(가짜 시계 불필요). 성능 시험만 실제 시계(CI 2배 여유).
- **HTTP(앱)**: Fastify `inject`.
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다. 마크다운 시험은 실제 `react-markdown`으로 그린다(동적 import를 시험에서 기다림).
- **로그**: pino 메모리 스트림. 개인 정보 시험은 `ATLAS_LOG_LEVEL=debug`.
- **끝-끝**: 큰 산출물 시험은 임시 워크스페이스를 `POST /api/v1/sources`로 등록하고 실제 모드로 바꿨다가 끝에 지우고 데모 모드로 되돌린다.

## 시험 데이터

- 데모: `demo/workspaces/**`(U1~U3).
- 고정 입력: `tests/u4-decisions-time/fixtures/real-shape/`(커밋함, `.prettierignore`, 이메일·URL 허용 규칙 시험으로 지어낸 값만 있는지 확인).
- 합성: 설계 한계 규모(인텐트 2,000, 항목 합 20,000, 가장 큰 인텐트 5,000 항목·클론 30·점 2,000), 256KB·1MB·2MB 산출물은 시험 안에서만 만든다. 저장소에 커밋하지 않는다.
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개, 시간·메모리·속성 시험은 요구 수만큼)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 기록 읽기 넓히기 | `server/record-reader-ext.test.ts` | 7 |
| 시간 규칙 | `server/time-rules.test.ts`, `server/time-rules.property.test.ts` | 8 + 3 |
| 이벤트 | `server/events.test.ts` | 8 |
| 지적 처리·선택지 | `server/dispositions-options.test.ts` | 6 |
| 단계 실행 | `server/runs.test.ts` | 8 |
| 색인 | `server/index.test.ts` (+ U3 `cache.test.ts`에 2) | 6 + 2 |
| 성능·메모리 | `server/perf.test.ts`, `server/memory/timeline.memory.test.ts` | 5 + 2 |
| API | `server/routes.test.ts`, `server/content.test.ts`, `server/privacy-log.test.ts`, `server/fixtures-check.test.ts` | 6 + 5 + 2 + 1 |
| 화면 | `web/layout.test.ts`, `web/graph.test.tsx`, `web/detail.test.tsx`, `web/outputs.test.tsx`, `web/markdown.test.tsx`, `web/search-slots.test.tsx`, `web/i18n.test.ts` | 5 + 7 + 7 + 4 + 8 + 6 + 1 |
| 끝-끝 | `e2e/u4-decisions-time/decisions.spec.ts` | 8 |
