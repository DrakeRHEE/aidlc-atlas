# 관측 설계 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/nfr-design/observability-design.md`, `reliability-design.md`, `security-design.md` 6절, `logical-components.md`, `inception/domain-design/components.md`, `construction/u34-briefing-privacy/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C50), U33 `service.ts`의 `BriefingLog`, `src/server/http/app.ts`.
>
> 로컬 앱이라 대시보드·경보·수집 서버가 없다. 관측은 표준 출력의 로그 줄, 시험, CI 결과다.

| 대상 | 어디서 보나 | 무엇이 보이나 | 이 단위의 변화 |
|---|---|---|---|
| 브리핑 로그 줄 | 서버 표준 출력(U33 `BriefingLog`) | 줄 종류, 범위 종류, 언어, 토큰 수, 결과 코드 | 없음. 이름 글·가명·가명 수·사람 키는 없다(NFR2.349) |
| 요청 실패 줄 | 서버 오류 처리기(`http/app.ts`) | `route`, `err.name`, `err.code` | 사람 문 실패는 `err.name` `BriefingPeopleDoorError`, 코드 없음(NFR2.350) |
| 가명표·색인 | 시험용 읽기 전용 값 `pseudonymTableCount`·`matcherBuilds` | 표 수, 바탕 색인을 만든 횟수 | 새로 더함. 시험에서만 읽고 화면·로그·API로 내보내지 않는다 |
| 화면의 가명 유지 | 브리핑 카드 `briefing-pseudonyms-kept` | 이전 브리핑의 가명을 되돌리지 못했다는 안내 한 줄 | 새로 더함(BR347.3) |
| 시간 | perf 프로젝트 `privacy.perf.test.ts` | GET cold·warm, 묶음 만들기 중앙값 | 새로 더함(NFR1.341·1.342) |
| CI | GitHub Actions 다섯 작업 | 통과·시간 | 시험만 늘어남(cicd-pipeline.md 2절) |

경보 규칙은 없다. 실패는 요청 하나로 끝나고, 화면이 그 상태를 보인다. 실제 데이터의 확인은 Build and Test의 수동 1회가 맡는다. 그 기록에는 모델·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다(NFR12.341).
