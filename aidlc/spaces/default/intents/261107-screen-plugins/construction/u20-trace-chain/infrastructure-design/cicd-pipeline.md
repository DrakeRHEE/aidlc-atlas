# CI·검사 흐름 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-design/logical-components.md`(시험 배치), `nfr-requirements/tech-stack-decisions.md`(NFR9.201·202), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0 | 로컬(구현 중) | `npm run build && node scripts/check-bundle.mjs` | 문구 키 추가 직후 중간 실측(여유 5,012B — 검토 m1) |
| 1 | 로컬(커밋 전) | `npm run verify` | test: `vitest.config.ts` include 두 곳(`tests/u20-trace-chain/{server,web}`) + `PATH_TARGETS` 27→28(trace-state.ts) + `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength` 28 동기화(값만). e2e: `tests/e2e/u20-trace-chain/`(testDir 재귀). 기존 시험 이동은 FD 4절 표(routes 단언 2곳, AC1.4.2 링크 이동, 샘플 줄 기대값 — 단언 수 유지). `trace-scale` 전후 `prebuildMs`를 **코드 요약에** 기록(이 시험이 NFR1.201·1.202의 CI 증거 — 검토 m2). 번들 검사 시험(`check-bundle-entry.test.ts` 등)이 문구 키 추가의 영향권인지 확인(검토 m5) |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(빨간 상태면 fix-forward 먼저) (verify 소요가 30분 한도에 닿는지 함께 봄 — 지금 약 10~20분, 검토 m4) → `git status --porcelain`에 `src/server/u9-traceability/chain/` 경로 없음 + `git diff --stat <단위 시작 커밋> -- src/server/u9-traceability/chain` 비어 있음(코드 요약 기록 — 검토 m3) → `git commit` 한 번(`u20-trace-chain: …`), `git push origin main` | — |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 verify + audit) | 불변(새 의존 없음) |

- 워크플로 파일 무수정, `demo:audit` 재생성 없음(샘플 불변).
- `trace-scale`이 CI에서 흔들리면 한도를 올리지 않고 team.md 안정화 규칙으로 고친다(별도 fix-forward 커밋).

## Assumptions & Open Questions

- 없음.
