# CI·검사 흐름 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단위의 `nfr-design/{performance-design.md, logical-components.md}`(시험 배치·청크 구성), `nfr-requirements/tech-stack-decisions.md`(NFR9.161·NFR9.162), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0a | 로컬(구현 초반) | 확장 fixture 예비 측정(`tests/u6-governance/fixtures/synth-governance.ts` 확장, 2,000×50, entries 50 — 검토 m2) | NFR1.162의 1,000/300ms가 실측으로 닿는지 **코드 생성 Step 초반에** 확인 — 어긋나면 요청자와 재협의(performance-design 1절) |
| 0b | 로컬(구현 중) | `npm run build && node scripts/check-bundle.mjs` | **vite 그룹과 `CHART_CHUNKS` 등록(임시 한도)을 먼저 넣은 뒤**(등록 없이는 청크 크기 검사가 돌지 않음 — 검토 m4) 탭 본문을 뗀 직후 중간 실측 1회(진입 여유 4,750B — 진입은 줄거나 중립이 목표, 청크 한도 61,440B는 실측으로 확정해 코드 요약에 근거 기록) |
| 1 | 로컬(커밋 전) | `npm run verify` | test: `vitest.config.ts` include — server 프로젝트에 `tests/u16-plugin-adoption/server/**/*.test.ts`·`web/**/*.test.ts`, web 프로젝트에 `web/**/*.test.tsx`(u6 선례 — 검토 m1). **시간 한도 시험(NFR1.161·1.162·1.164 — 200 fixture·2,000×50·200열 완료)은 `tests/u16-plugin-adoption/server/perf/`에 두어 `perf` 그룹(groupOrder 1)에서 홀로 돌림**(server 프로젝트 exclude + perf include — U15 선례, CI 흔들림 방지; 검토 m1·m3). 메모리 시험(NFR1.166)은 기존 `memory` 프로젝트의 `governance.memory.test.ts`에 추가(검토 m3) + `PATH_TARGETS` 28→29(`src/server/u6-governance/adoption/judge.ts` [u16-plugin-adoption] — `rules/**` 소유 글롭 밖이라 u6 단독 집계 불변, nfr-design M-2) + `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength` 29 동기화(값만). 번들: `check-bundle.mjs` `CHART_CHUNKS`에 `governance-plugins` 추가 — u13 `check-bundle-charts` 시험이 청크 목록 기대값을 얻음(값만). e2e: `tests/e2e/u16-plugin-adoption/`(testDir 재귀, axe 라이트·다크 × 탭 4 + 설정 오류 상태). 기존 시험 이동은 FD 4절 표(사내 도구 표 단언은 `u6-internal-status-table`로 내용째, 열거 소비처 값 추가, 쿼리 없음 바이트 동일 캡처 회귀 — **파일별 전후 단언 수 표는 코드 요약의 필수 항목**(검토 m5), 단언 수 유지) |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(빨간 상태면 fix-forward 먼저) → 기록 커밋(`aidlc: …`) → `git commit` 한 번(`u16-plugin-adoption: …`), `git push origin main` | 샘플 데이터 경로 diff 비어 있음 확인(NFR4.161 — demo/ 무변경, 코드 요약 기록) |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 verify + audit) | 불변(새 의존 없음, 워크플로 파일 무수정) |

- 규모·메모리 시험이 CI에서 흔들리면 한도를 올리지 않고 team.md 안정화 규칙으로 고친다(별도 fix-forward 커밋, 예: `tests: …`).
- `demo:audit` 재생성 없음(샘플 불변). 실제 사내 데이터는 어떤 형태로도 저장소에 넣지 않는다(project.md Forbidden).

## Assumptions & Open Questions

- 없음.
