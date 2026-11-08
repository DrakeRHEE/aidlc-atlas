# CI·검사 흐름 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `nfr-design/{performance-design.md, logical-components.md, observability-design.md}`, `nfr-requirements/tech-stack-decisions.md`(NFR9.171·NFR9.172), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0 | 로컬(구현 중) | `npm run build && node scripts/check-bundle.mjs` | 새 문구 키와 배지 부품 추가 직후 중간 실측 1회(기준 701,877B, 여유 7,733B — 목표 순증가 +1,500B 이하, 강제 기준은 한도 709,610B) |
| 1 | 로컬(커밋 전) | `npm run verify` | test: `vitest.config.ts` include — server 프로젝트에 `tests/u17-gantt-plugin-stages/server/**/*.test.ts`**와 `web/**/*.test.ts`**(u4·u6 선례와 같은 꼴), web 프로젝트에 `web/**/*.test.tsx`. **순수 웹 함수 `gantt-groups.ts`의 시험은 DOM이 없으므로 `.test.ts`로 쓰고 위 server include가 잡는다**(검토 m1 — `web/*.test.ts`를 어느 프로젝트도 잡지 않으면 그 파일의 95% 기준이 실패한다). `PATH_TARGETS` **29→31**(`src/server/u4-decisions-time/timeline/plugin-attribution.ts`·`src/web/u4-decisions-time/timeline/gantt-groups.ts`를 [u17-gantt-plugin-stages] 소유로; `gantt-rows.ts` 소유자는 `[u11-intent-detail]` 그대로) + `tests/u10-visual-kit/server/vitest-config.test.ts`의 **개수 단언(`toHaveLength(29)` → 31)·시험 이름('twenty-nine' → 'thirty-one')·단위별 개수 주석 줄** 손질(검토 m2 — 순서 단언은 `PATH_TARGETS` 자기 참조라 손댈 것이 없다) + `semantic-colors.test.ts`는 둘이다: 의미 개수 `toBe(27)` → `toBe(28)`(37행, **값만**)과 NFR3.173의 **토큰 구별 단언 1건 추가**(플러그인 그래픽 토큰 값이 페이즈·모델 행 값과 모두 다름) — 값 변경과 단언 추가를 코드 요약에 구분해 적는다(검토 m3). e2e: `tests/e2e/u17-gantt-plugin-stages/`(testDir 재귀, axe 라이트·다크 × 3 접힘 상태). 기존 시험 이동은 FD 4절 표(`gantt.test.tsx` 34·`gantt-rows.test.ts` 22·`gantt-perf.test.ts` 4·`detail-tabs.spec.ts` 39는 값·선택자만, `decisions.spec.ts` 44·`demo.spec.ts` 37은 불변 확인 — **파일별 전후 단언 수 표는 코드 요약 필수 항목**) + `gantt-perf.test.ts`에 계획된 행 200개 케이스 추가(같은 한도) |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(빨간 상태면 fix-forward 먼저) → 기록 커밋(`aidlc: …`) → `git commit` 한 번(`u17-gantt-plugin-stages: …`), `git push origin main` | `demo/` diff 비어 있음 확인 + `package.json` diff 비어 있음 확인(코드 요약 기록) |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 verify + audit) | 불변(새 의존 없음, 워크플로 파일 무수정) |

- 시간 시험이 CI에서 흔들리면 **한도를 올리지 않는다**(team.md). `gantt-perf`는 지금 `server` 프로젝트에 있고 U17은 그 자리를 바꾸지 않되, 200행 케이스가 측정 구간을 늘리므로 순서를 미리 정해 둔다(검토 m5):
  1. 구현 때 **로컬에서 여러 번(최소 3회) 재어 중앙값과 최댓값을 코드 요약에 기록**한다.
  2. CI에서 **한 번이라도** 한도를 넘으면 한도를 그대로 두고 `gantt-perf.test.ts`를 `perf` 그룹(`fileParallelism: false`, 모든 프로젝트 뒤 단독 실행)으로 옮긴다 — U16이 U9 `trace-scale`을 같은 이유로 옮긴 선례와 같은 조치이고, 별도 fix-forward 커밋(`tests: …`)으로 남긴다.
- 실제 사내 데이터는 어떤 형태로도 저장소에 넣지 않는다(project.md Forbidden).

## Assumptions & Open Questions

- 없음.
