# 보안 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `nfr-requirements/security-requirements.md`(NFR2.171~173·NFR5.171·NFR11.171), `functional-design/rules.md`(BR129).

## 1. 입력 검사 (NFR2.171)

- 새 질의·새 본문·새 경로가 없다. `/intents/:intentKey/stages`의 `intentKey` 검사는 지금 `checkKey` 그대로. 응답은 선택 필드 둘만 는다(C35).

## 2. 출력 취급 (NFR2.172~2.173)

- 플러그인 이름·슬러그·페이즈는 React 글자 자식으로만 그린다(배지 글자 포함). `dangerouslySetInnerHTML` 없음.
- 로그 무추가: 귀속·묶기 모두 로그를 내지 않는다(U15·U16 규칙 유지).

## 3. 조회 전용 증명 (NFR5.171)

- 새 파일 읽기 없음 — 귀속 입력은 스냅샷의 `pluginStageNodes`뿐이다. **server 시험**으로 간트 요청 전후 샘플 `stage-graph.json`·`harness.json`의 SHA-256이 같음을 확인한다(대상 집합: studio·orders·insights의 `.claude/tools/data/`).
- `child_process`·`node:fs` 부재는 기존 ESLint 규칙과 `lint-boundaries.test.ts`가 새 파일 둘(`plugin-attribution.ts`·`gantt-groups.ts`)도 덮는다(경로 글롭이 `src/server/u4-decisions-time/**`·`src/web/u4-decisions-time/**`를 포함하는지 확인만 한다).

## 4. 경계 (NFR11.171)

- U4는 U6를 가져오지 않는다 — **기존 시험으로 충분**하다(`tests/u6-governance/server/lint-boundaries.test.ts` 57행). 시험을 더하지 않는다(검토 R-5).
- 귀속 조합은 `src/server/u4-decisions-time/timeline/plugin-attribution.ts`(기록 형식 해석이 아니라 스냅샷 값 조합이므로 record-reader로 옮기지 않는다), 묶기는 `src/web/u4-decisions-time/timeline/gantt-groups.ts`, 색 토큰·배지는 `src/web/app-shell/visual/`, 계약은 `src/shared/contracts/decisions.ts`.

## Assumptions & Open Questions

- 없음.
