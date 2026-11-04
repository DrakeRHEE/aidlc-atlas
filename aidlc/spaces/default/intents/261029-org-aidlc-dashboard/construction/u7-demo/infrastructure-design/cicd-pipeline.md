# CI/CD 파이프라인 — U7 시연

> 입력: U1~U6 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간, 기존 시험 고치기 원칙), `construction/u7-demo/nfr-design/`(performance-design.md NFR6.59~NFR6.61, security-design.md NFR4.5, logical-components.md 변경 목록), `infrastructure-specification.md`, team.md.
>
> 흐름과 작업 두 개(`verify`, `audit`)는 그대로다(워크플로 파일은 뒤의 CI Pipeline 단계가 만든다). U7의 CI 변경은 모두 `npm run verify` 안(설정·시험·생성기)에 있고 워크플로 YAML 변경은 없다. 새 의존 설치는 없다.

## U7이 더하는 것

1. **Vitest 설정**: `server` include에 `tests/u7-demo/server/**/*.test.ts`·`tests/u7-demo/web/**/*.test.ts`, `web` include에 `tests/u7-demo/web/**/*.test.tsx`. 경로 기준은 더하지 않는다(전체 80, time-rules 95, u5 ledger 95, u6 rules 95 그대로). 시험 파일과 프로젝트: `server/{featured,routes,scale,demo-guide}.test.ts`·`server/lint-boundaries.test.ts` → `server`, `web/{guide,highlight,role,sample-notice,badge,shell-panel}.test.tsx` → `web`, `web/{scenes,i18n}.test.ts` → `server`.
2. **ESLint**: `src/server/u7-demo/**` 블록(쓰기 fs·`child_process`·네트워크·전역 fetch·런타임 RegExp 금지, U4·U5는 입구만 — U1~U6 제한 다시 적음), 앞 단위(U1~U6 서버, `src/web/**` 중 U7 밖) 블록에 `u7Whole`(단위 폴더 밖 `main.ts`는 대상 아님). 린트 시험.
3. **샘플 데이터**: 생성기는 시드 하나의 난수 흐름을 모든 인텐트·클론이 차례로 나눠 쓰므로(clone ID 포함), billing 항목 둘은 `DEMO_INTENTS` **맨 끝(sandbox 뒤)** 에 붙인다. 순서: (1) `demo/workspaces/billing/**` 표지·하니스·스페이스·상태 파일·`intents.json`, (2) 생성기 끝에 billing 항목 추가, (3) `npm run demo:audit`, (4) `git diff --stat`으로 기존 감사 기록 파일 변화 0 확인(바뀌면 순서를 고침), (5) 생성된 billing clone ID 하나를 `demo/people-mapping.json`에 연결, (6) `demo/demo-guide.json`, (7) `npm run demo:audit:check`. `demo:audit:check`는 verify에 그대로.
4. **샘플 값 검사 넓히기**: U1 `tests/u1-walking-skeleton/server/demo-data.test.ts`의 검사 범위를 `demo/` 전체로(이메일 example.com, URL `https://github.com/demo-*`·`https://docs.example.com/…`만, 기존 확인 그대로), `people-mapping.json`의 이름은 지어낸 이름 허용 목록과 대조.
5. **AC1.4.1 서버 시험**: `tests/u7-demo/server/scale.test.ts` — 임시 앱 루트(가짜 `.git/config` origin, `.claude` 폴더, 최소 인텐트)의 self 출처 + `demo/workspaces` 샘플 출처 넷으로 스냅샷을 만들어 조직 3·프로젝트 5·하니스 2종·미확인 참여자·변경 요청과 지적 처리 인텐트를 단언(시험 환경은 `ATLAS_DEMO_SELF=off`라 따로 구성).
6. **끝-끝 시험**: `tests/e2e/u7-demo/demo.spec.ts`. 시간 단언은 U1·U2와 같이 `CI=true`면 한도 2배(`FACTOR`). 샘플 모드(e2e는 `ATLAS_DEMO_SELF=off`)로 [▶ 시연 시작] → [다음] 7번(장면 1~8, 장면마다 이동 1초·강조 찾음·발표 메모, AC5.1.1), 3번째 장면에서 실제 모드로 바꾸면 3번째에 머물고 '이 모드에는 보여줄 데이터가 없습니다'(e2e 실제 모드는 출처 없음, AC5.1.2), Esc → 패널 닫힘·포커스 [시연 시작](AC5.1.3), 열린 Select에서 Esc → 패널 그대로, 역할 '감사' → /decisions·'확산 담당' → /plugins?tab=status·메뉴 항목 수 같음(AC5.4.1, AC5.4.2), 상단 '데이터: 샘플' 글자, 라이트·다크 axe 심각·중대 0. `beforeEach`·`afterEach`에서 U2 끝-끝과 같이 `PUT /settings`로 샘플 모드로 되돌리고 읽기 완료를 기다린다. localStorage 역할은 Playwright가 시험마다 새 컨텍스트를 만들어 남지 않는다(`afterEach`에서 `page.evaluate(() => localStorage.clear())`도 한 번).
7. **기존 시험 고치기**(기대값만, 확인 수 유지 — 코드 생성 요약에 목록):
   - 등록·상단 막대: U1 `app-shell.test.tsx` 등록 단위 목록, U1 fake-api에 `/demo/featured` 분기(더하기만)와 `calls` 비교 시험, 상단 막대 요소 수를 세는 시험.
   - billing으로 인텐트·스페이스·상태 수가 6 → 8 등으로 바뀌는 곳: U2 `demo-audit.test.ts`(DEMO_INTENTS 길이·개수), U1 `demo-data.test.ts`(워크스페이스 목록, 팀 수, 상태 수, 진행 중 수, 상태 파일 수, `intents.json` 수), U1 `org-directory.test.ts`(스페이스 수, intentCount 합), U1 `routes.test.ts`, 끝-끝 `skeleton.spec.ts`·`ingestion.spec.ts`의 행 수(`toHaveCount(6)` 약 14곳, demo-platform 거르기 3), `hierarchy.spec.ts`의 대시보드 카드(인텐트·진행 중).
   - billing으로 바뀌는 U3~U6 숫자: 프로젝트·워크스페이스 수, 하니스 목록, 제외 건수(U5 '다른 하니스' 1 더함), 확인 불가 칸(U6), 버전 분포 '2.10.4 · Kiro · 1'.
   - '데모' 문구를 확인하는 시험 5파일·끝-끝 3파일.
   - 위 목록은 조사 기준이며, 코드 생성 때 `npm test`·`npm run test:e2e`로 빠진 곳을 찾는다.

## 관문 (U1~U6 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm run demo:audit:check` | billing 포함 차이 0 |
| `npm test` | U7 시험 포함 통과 + 전체 줄 80% + 경로 기준 셋 그대로 |
| `npm run test:e2e` | U1~U7 끝-끝 통과, axe 심각·중대 0 |
| `npm run lint` | U7 경계 규칙 |
| `npm run check:bundle`, `npm run audit` | 그대로 |

## 비밀 값

없음. `permissions: contents: read` 유지.

## 배포와 되돌리기

U1~U6 그대로. 저장 데이터가 없다.

## 무료 실행 시간

U7 시험이 `verify` 하나를 약 1~2분 늘릴 것으로 본다(장면 8개 대기, 라이트·다크 axe). `verify`가 Node 22·24 두 개라 푸시당 약 19~25분, 30번이면 약 720분으로 월 2,000분 안이다. 첫 실행 뒤 실측으로 다시 적는다.

## Assumptions & Open Questions

None.
