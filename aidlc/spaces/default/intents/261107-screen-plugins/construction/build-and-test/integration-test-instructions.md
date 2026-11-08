# 통합 시험 안내 — AIDLC Atlas 화면·플러그인 인텐트 (Standard)

> 입력: U15~U21 `code-generation/unit-test-instructions.md`, U15~U21 `infrastructure-design/cicd-pipeline.md`, `inception/contract-design/contract-summary.md`(C30~C39), `vitest.config.ts`, `playwright.config.ts`, 지난 인텐트 `integration-test-instructions.md`.

## 도구와 설정

- **Vitest** 프로젝트: `server`(Node — 서버와 DOM 없는 화면 순수 함수), `web`(jsdom), `perf`(시간 측정 — U15·U16·U21 perf와 U9 trace-scale, 모든 프로젝트 뒤 **한 파일씩** 단독 실행), `memory`(`--expose-gc`), `git`. 시험 환경은 `ATLAS_DEMO_SELF=off`.
- **Fastify `inject`**: 서버 시험은 실제 라우트를 포트 없이 부른다(C30~C39 응답 모양, 400·404·409, 쿼리 없음 바이트 동일).
- **Playwright + axe**(Chromium): `npm run build` 뒤 실제 빌드 서버(CSP 적용)를 띄워 화면을 끝까지 누른다. axe는 **등급 무관 0건**, 라이트·다크. 콘솔 감시는 공용 `tests/e2e/helpers/problems.ts`(`channel: 'chromium'`), 사이드바는 공용 `tests/e2e/helpers/navigation.ts`의 `ensureNavigationOpen`으로 연다.

## 단위 사이 경계와 그것을 확인하는 시험

| 경계 | 계약 | 시험 |
|---|---|---|
| 플러그인 기록 읽기(RecordReader → 스냅샷, U15) | C30 | U15 `plugins`·`harness-plugins` 시험(매니페스트·도장·`harness.json`·그래프 노드, 크기 상한·경로 안전·읽기 문제 1건) |
| 적용 판정(U15 스냅샷 → U16 판정 → C33 응답) | C30·C32·C33 | U16 `judge.test.ts`(6줄 표 전 조합), `plugin-status-aidlc.test.ts`(쿼리 없음 **바이트 동일** 캡처 회귀, 지연 메모 0/1회), `catalog.test.ts` |
| 세 경로 숫자 일치(C33 페이지·셀·C34 게이트) | C33·C34 | U16 `adoption-agreement.test.ts` |
| C34 요약 → 확산 접기(U16 → U21) | C34·C39 | U21 `plugin-spread.test.ts`(두 분기), `spread-route.test.ts`(두 경로 값 일치 + 교차 순서 `aidlcBuilds` 1) |
| 귀속(U15 그래프 노드 → U17 타임라인 → C35 응답) | C30·C35 | U17 `plugin-attribution.test.ts`(네 경우·첫 노드 승), `stages-route.test.ts`(`DECISIONS_REQUIRED_FIELDS` 불변·`/events` meta 불변·캐시 1회) |
| 분할 패널 공유(U19 앱 틀 ↔ 가이드·탐색) | C36 | U19 `restore-rules.test.tsx`·`explorer-master-detail.test.tsx`, U7 장면 e2e |
| 추적 판정(U20 → C15·C17 응답) | C38 | U20 `index-paths.test.ts`(네 경로 일치), routes 정확 일치 단언의 선택 필드 허용 |
| 카드 한 규격(U18 VisualKit ↔ 쓰는 화면들) | C37 | U18 카드 규격 e2e(`dashboard.spec.ts` — 네 화면 측정 + 경계 폭), `semantic-colors.test.ts`(의미 28개·3:1) |

## 끝-끝 흐름(샘플 모드, 실제 빌드)

1. `/plugins` 네 탭 — 샘플 7상태(AC13.1.1), 자동 등록(AC13.1.2), 사내 도구 탭 보존, 설치·합성 버튼 부재.
2. 인텐트 상세 간트 — 샘플 studio 인텐트의 돈 플러그인 단계 배지 + 계획된 단계(막대 없는 행), 페이즈 묶음 접기(AC13.1.3·US8.1).
3. `/explore` 마스터-디테일 — 트리 선택 → 패널, 가이드와의 패널 공유(U19), 역할 상자 없음.
4. `/trace` — 사슬 트리 펼침, not-yet 표시(U20).
5. `/reports` 플러그인 확산 탭 — 두 분기 줄·빈 상태(U21).
6. 900px — 문서 가로 넘침 0(네 화면), `[시연 시작]` 한 줄, 사이드바 접힘(U21).
7. 콘솔 — 바뀐 화면 전부 오류·페이지 오류·4xx/5xx 0건(`channel: 'chromium'`).
8. 시연 가이드 8장면(U7)과 시연 선택자(`u6-status-table`·`u4-timeline` 등) 전부 동작.

## 돌리기

```bash
npm run verify                      # 전부 (CI와 같은 명령)
npx vitest run tests/u15-plugin-records tests/u16-plugin-adoption tests/u17-gantt-plugin-stages \
  tests/u18-metric-cards-dashboard tests/u19-explorer-master-detail tests/u20-trace-chain tests/u21-polish-spread
npx vitest run --project perf       # 시간 한도(홀로)
npx vitest run --project memory     # 메모리 한도
npx playwright test                 # 끝-끝 전체
```

## Assumptions & Open Questions

- 없음.
