# 보안·품질 요구 — u28-visual-polish

> 입력: `construction/u28-visual-polish/functional-design/{functional-spec,rules,frontend-components}.md`(BR261~263), `inception/requirements-analysis/requirements.md`(NFR2·NFR3·NFR4·NFR5·NFR7·NFR8·NFR9·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C25 색 목록·C43 EmptyState·가져오기 경로 규칙), codekb `technology-stack.md`, 기존 시험·설정(`tests/u10-visual-kit/server/semantic-colors.test.ts`, `tests/u10-visual-kit/helpers/cloudscape-tokens.ts`, `vitest.config.ts` PATH_TARGETS, `scripts/check-bundle.mjs`, `vite.config.ts`, `eslint.config.js`).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.281 | 새 경로·새 쓰기·새 데이터 없음. 빈 상태 문구와 색은 화면 코드의 상수이고, 기록에서 온 글자는 지금처럼 React 글자 자식으로만 | NFR2 | 코드 검토 + 기존 보안 시험 녹색 |
| NFR3.281 | axe 위반 **등급 무관 0건**, 라이트·다크: 비용 화면(도넛 두 개·막대), 사람 화면(미확인 클론 ✓ 빈 상태·묶을 만한 사람 빈 상태·사람 목록 빈 상태), 조직 탐색 첫 화면, 여덟 곳의 빈 상태. ✓ 톤은 장식 ✓ + 읽기 프로그램용 좋은 소식 낱말(U22 부품). 빈 상태는 지연 묶음이 온 뒤 잰다. **상태 생성**: 빈 표는 임시 작업 공간 또는 `page.route` 응답 치환(쓰기 없음 — U24·U25 선례) | NFR3, team.md | e2e axe(라이트·다크) |
| NFR3.282 | **에이전트 8색(요청자 결정 — NFR 요구 Q1 A 개수 8, Q2 A 조합)**: Cloudscape 차트 토큰 **`colorChartsPaletteCategorical36`, `colorChartsYellow900`, `colorChartsPaletteCategorical32`, `colorChartsGreen1200`, `colorChartsPaletteCategorical34`, `colorChartsYellow500`, `colorChartsGreen700`, `colorChartsRed800`을 이 순서로** `--atlas-g-agent-1..8`에, 순위 1~8위는 그 색, 9위 이후·금액 없는 줄은 중립색("기타"). 조건(라이트·다크 각각): (a) 배경(#ffffff·#161d26) 위 그래픽 대비 3:1, (b) 모델 9색 모두와 ΔE ≥ 10, (c) 에이전트 8색끼리 ΔE ≥ 10, **(d) 모든 고정 의미 색 — `SEMANTIC_COLORS`의 모든 행(중립 포함 — 도넛의 "기타" 조각이 중립색)의 그래픽 값 — 과 ΔE ≥ 10**(시험은 범위 필터 없이 모든 행을 본다), **(e) 값 겹침 없음: 라이트·다크 각각, 그리고 모드를 가로질러서도, agent 행을 뺀 `ALL_THEME_VALUES`의 그래픽·글자 값 모두와 다름**(기존 U17 겹침 시험은 같은 모드의 그래픽 값만 보므로 agent 범위는 이 넓은 판정을 따로 둔다). **ΔE 계산(NFR 검토)**: 설치된 Cloudscape 테마 값(기존 BR80.3 읽기 절차·`cloudscape-tokens.ts` 도우미 — 여덟 토큰 이름 모두 도우미의 이름 규칙으로 읽힘)을 sRGB(감마 풀기) → XYZ(D65) → CIE Lab(기준 백색 D65)으로 바꾸고 CIE76(Lab 유클리드 거리)으로, **반올림 없이 원 값으로 ≥ 비교**. 실측(Q2, 검토 재측정 일치): 대비 라이트 ≥ 3.0099(34번)·다크 ≥ 3.7279(32번), 모델과 ≥ 10.7609(32번), 서로 ≥ 20.7084, 고정 의미 색과 ≥ 10.8811(36번 ↔ phase.ideation — 중립과는 41.75/37.51), 값 겹침 0(모드를 가로질러도 0). **라이트 대비 여유는 0.01뿐이다** — Cloudscape 갱신으로 BR80.3 시험이나 이 조건이 실패하면 기준을 낮추지 않고 멈춰 요청자에게 묻는다(조합 다시 고르기 포함). 범례·표의 이름 글자 병기 유지. 처음 기준(9색, 모델 색과 ΔE ≥ 20)은 지금 테마로 만들 수 없음을 검토가 실측했다(≥ 20은 1색뿐). Q1 A의 첫 조합(범주 21·26·30·32·34·36·38·40)은 코드 생성 실측에서 40번 라이트 `#cc5f21`이 상태 색 `colorChartsStatusMedium`과 같아 (e)를 어겨 되돌아왔다(Q2) | NFR3, FR9.2·9.3, BR262.1, NFR 요구 Q1 A·Q2 A | U10 색 목록 시험 확장(값 겹침 금지) + 새 에이전트 색 시험(토큰 이름·순서, 대비, ΔE 세 조건, 값 겹침) |
| NFR4.281 | 시험 데이터는 지어낸 값(샘플·임시 작업 공간·응답 치환)만 | NFR4, project.md Forbidden | 시험 데이터 리뷰 |
| NFR5.281 | 출처 폴더·앱 데이터 폴더에 쓰지 않는다(시험의 임시 작업 공간은 저장소 밖 임시 폴더 — U26 선례) | NFR5 | 코드 검토 |
| NFR7.281 | 호환: 세 가족(결정 종류·페이즈·플러그인)의 행·값·글리프와 모델 9색은 변경 전후 동일(BR261.2), C25 공개 함수(`semanticColor`·`modelAgentColor`) 이름·결과 불변(에이전트 쪽은 새 `agentColor`), C43 EmptyState props 불변. 기존 시험이 확인하던 내용은 새 표기를 확인하는 단언으로 옮기고 **단언 수를 줄이지 않는다**(이유는 코드 요약): 비용 화면의 에이전트 색 단언(→ `--atlas-g-agent-*`), 사람 화면·조직 탐색·인텐트 목록·피드·결정 찾기·추적·비용 표·팀 상세·설정의 빈 상태 단언(같은 test id, 새 제목·설명), 인텐트 목록 [필터 지우기]의 id(`u3-intent-clear` → 감싸는 id 안의 `empty-state-action`), U10 색 목록 시험의 행 수·범위 수. 시연 가이드의 비용·사람·조직 탐색 장면 동작 유지 | NFR7, team.md Testing Posture, BR261.2·263.4 | 기존 시험 갱신 리뷰 + e2e |
| NFR7.282 | **AC9.1.1 합격 시험**(BR261.1): 화면 소스 전체(`src/web`, 색 정의 두 파일 밖)를 훑어 (1) 세 가족의 토큰 이름·변수 참조는 공용 변수로만, (2) 세 가족의 라이트·다크 hex 값은 허용 목록 두 곳(그래프 사람 레인 `#c33d69`, 설정 스위치 `#2ea597` — 파일:줄·뜻·이유) 밖에서 0건, 허용 목록에 새 줄이 들면 실패 | FR9.1, AC9.1.1, BR261.1 | 새 정적 시험 |
| NFR8.281 | 새 문구 전부 ko·en. 빈 상태 묶음의 문구 표는 진입 문구 목록의 키 겹침 검사 밖이므로 시험으로 지킨다 — ko·en 쌍 일치, 빈 값 없음, 접두사 규율(NFR 설계가 접두사를 정함), 열한 자리 전부 있음 | NFR8, U24 part-messages 선례 | 단위 시험(키 검사) |
| NFR9.281 | 커버리지 바닥·경로별 기준 불변. 신설 순수 파일(빈 상태 자리 표 — 자리 id → 제목·설명·긍정·대체 규칙, 가칭)을 PATH_TARGETS에 기존 형식(95%, 소유 `u28-visual-polish`)으로 등재하고 실측 100% 기록. **이미 등재된 경로를 고치는 경우 소유 단위를 바꾸지 않는다**: `src/web/u5-cost/charts/donut-slices.ts`(u13)에 더하는 코드의 시험은 `tests/u13-cost-report-charts/` 폴더에. 새 시험 폴더 `tests/u28-visual-polish/` include 등재(server `*.test.ts`, web `*.test.tsx`) | NFR9, team.md(경로별 기준 소유 규칙), U25 선례 | vitest 전체·소유 단위별 실행 커버리지 |
| NFR10.281 | 새 실행 의존 0. 진입 묶음(gzip) 한도 709,610B 불변 — **이 단위 몫 +600B 이하**(직전 708,281B → 708,881B 이하). 빈 상태 부품·문구는 처음부터 지연 묶음 `empty-states`(BR263.3), 그 묶음에 경로 한도 시작값을 둔다(NFR 설계). 넘으면 U25가 덜 쓴 369B까지 쓰고(709,250B 이하 — 기록), 그래도 넘으면 한도를 바꾸지 않고 멈춰 요청자에게 묻는다(BR263.3). U29 몫 +200B는 건드리지 않는다 | NFR10, U24 NFR10.241, BR263.3 | `npm run check:bundle` 실측 |
| NFR11.281 | 경계: 화면들은 visual-kit·app-shell·contracts만 가져온다(기존 규칙). 지연 빈 상태 부품의 자리는 여러 화면이 함께 쓰므로 화면 폴더가 아닌 app-shell 쪽에 둔다(NFR 설계가 확정). `EmptyStateKit`은 지연 묶음 쪽 파일만 가져와 진입에 들지 않게 한다 — **visual-kit `index.ts`의 `EmptyStateKit` 값 재내보내기(지금 31번 줄)를 빼고 타입만 남기며**(U25 칩 선례, 계약 C43 가져오기 경로 규칙 — 지금 index.ts로 이 부품을 가져오는 곳·시험 없음), **`empty-states`를 check-bundle의 이름 붙은 묶음 목록(`CHART_CHUNKS` — 진입에서 정적으로 닿지 않음·import()로만 적재·경로 한도)에 올린다**(NFR 검토). 새 색 참조는 `--atlas-g-*`만 | NFR11, BR263.3, 계약 C43 가져오기 경로 규칙, NFR 검토 | ESLint 경계 + check-bundle 묶음 검사 + 시험(index.ts에 값 재내보내기 없음) + 코드 검토 |

## 위협 고려

- **정보 노출**: 새로 보이는 데이터 없음 — 빈 상태 문구와 색 변경뿐.
- **입력 주입**: 사용자 입력 없음.
- 인증·인가: 로컬 단일 사용자 — 기존대로 없음(범위 밖).

## Assumptions & Open Questions

- 없음.
