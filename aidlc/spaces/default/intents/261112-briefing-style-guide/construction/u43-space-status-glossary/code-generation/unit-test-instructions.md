# 단위 시험 안내 — u43-space-status-glossary

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`
  - 대상: 순수(`space-status`, `glossary`, `term-of-source`), 사실 묶음 termId, 서비스, 라우트, 근거 줄, 린트, 묶음
  - 위치: `tests/u43-space-status-glossary/server/`
  - `vitest.config.ts` server `include`에 `tests/u43-space-status-glossary/server/**/*.test.ts`를 더한다.
- **web 프로젝트**(jsdom + Testing Library)
  - 위치: `tests/u43-space-status-glossary/web/**/*.test.tsx`
  - 대상: 펼침, 히어로·KPI·감사 가능성, 팀 상황, 근거 줄
- **perf**
  - 새 파일은 없다. `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`에 항목 둘을 더한다. 파일 수는 10 그대로다.
  - 세계는 그 파일의 `anomalyWorld`(스페이스 200개)다.
- **바깥 호출:** 없다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값뿐이다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u43-space-status-glossary
npx vitest run --project web tests/u43-space-status-glossary
npx vitest run --project perf tests/u32-anomalies
npx playwright test tests/e2e/u43-space-status-glossary
```

첫 시험을 쓰기 전에 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 셋이다.
- `src/server/u11-briefing/anomalies/space-status.ts`
- `src/shared/glossary/glossary.ts`
- `src/shared/glossary/term-of-source.ts`

```bash
npx vitest run --coverage tests/u43-space-status-glossary
```

이 단위가 고치지만 소유하지 않는 경로는 소유 단위 시험으로 잰다.
- U32 소유: `anomalies/service.ts`·`routes.ts`
- U33 소유: `fact-pack.ts`

```bash
npx vitest run --coverage tests/u32-anomalies tests/u33-briefing-thread
```

단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u8-reports-analytics tests/u10-visual-kit tests/u12-hero-metrics tests/u32-anomalies tests/u33-briefing-thread tests/u34-briefing-privacy tests/u35-bedrock-client tests/u38-shared-components tests/u43-space-status-glossary
npx playwright test tests/e2e/u38-shared-components tests/e2e/u39-screens-shell-dashboard tests/e2e/u40-screens-intent-detail tests/e2e/u43-space-status-glossary
```

폴더 이름은 Step 1에서 `ls tests`로 맞춘다. 없는 폴더는 빼고, 히어로·KPI·감사 가능성 시험이 있는 폴더는 더한다.

## 예상 시험 (약 70 + perf 둘 + e2e 하나)

| 파일 | 내용 | 수 |
|---|---|---|
| server/glossary.test.ts | id 유일, ko·en, 길이, 한 줄, 표지 위치, 가져오기 없음 | ~4 |
| server/space-status.test.ts | 막힘(여섯 경우), 수(archived·other 제외), 첫 특이점(동점·섞기·other), 순서 넷, 빈 스페이스, 오래됨 | ~14 |
| server/term-of-source.test.ts | 출처별 id, 없는 출처, 대응 ⊂ 용어집, 빠짐 | ~4 |
| server/fact-pack-terms.test.ts | termId, 판 3, 해시, JSON 훑기 자리, 최악 ≤ 40,000 | ~6 |
| server/lint-u43.test.ts | 용어집 순수, 웹 가져오기 금지·예외 | ~2 |
| server/service-spaces.test.ts | 동시·순차 판정 1회, 로그 1줄, 수 대조, stale 하나·전부, 409, 메모 칸 | ~9 |
| server/routes-spaces.test.ts | 필드·meta, 쿼리 400, Host, no-store, 샘플, 순서 | ~6 |
| server/evidence-terms.test.ts | 근거 줄 termId, 캐시에 0건, 코덱 판 2 | ~3 |
| server/check-bundle-u43.test.ts | 진입 표지, 새 청크 등록 | ~2 |
| web/glossary-popover.test.tsx | 이름, 열기, 다시 열기, 실패·다시 시도, 같은 글자 | ~6 |
| web/hero-kpi-assurance.test.tsx | 히어로 넷, 틀에 없음, labelledby, 지렛대 labelRef 밖, h2 이름 | ~6 |
| web/team-status.test.tsx | 순서, href, 수, 배지, 빈 문구, stale, 0 스페이스, 불러오는 중·실패, 200장 | ~6 |
| web/evidence-popover.test.tsx | 출처 옆 단추, 없는 줄 | ~2 |
| U32 perf(항목 둘) | `/anomalies/spaces` cold·warm, 응답 ≤ 200KB | 2 |
| e2e/team-status-glossary.spec.ts | 팀 상황(순서·링크·빈 문구·axe 두 테마), 펼침(키보드·다시 열기·axe 두 테마) | 1 명세 |
| 기존 시험(기대값 이동) | 판 3·해시, 메시지 수, 청크 목록, 히어로·KPI·근거 줄 | 단언 수 그대로 |
| U10 vitest-config 시험 | PATH_TARGETS 84, U43 한정 실행 | 기존 수 이상 |

## 커버리지 목표

- 새 순수 셋은 PATH_TARGETS 95%이고 소유는 `u43-space-status-glossary`다. 이 단위 시험만으로 95% 이상이어야 하며, 실측을 코드 요약에 적는다.
- U32·U33 경로는 소유 단위 시험만으로 95% 이상을 지킨다. U43이 더한 분기도 U43 시험이 덮는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 데이터는 데모 스냅샷(`demoSnapshot`)과 U32 시험 틀(`anomalyWorld`, 문 가짜)이다. 지어낸 스페이스·인텐트·특이점도 쓴다.
- 동시 호출 시험은 문 가짜에 지연을 넣어 두 요청이 겹치게 만든다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
