# CI·검사 흐름 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-design/logical-components.md`(시험 배치, `vitest.config.ts` 네 곳), `nfr-requirements/tech-stack-decisions.md`(NFR9.151~NFR9.153), `.github/workflows/ci.yml`, `package.json` `verify`, team.md(커밋 전 로컬 `npm run verify`, 푸시 뒤 GitHub Actions Node 22·24).

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 1 | 로컬(커밋 전) | `npm run demo:audit` | studio 인텐트 감사 기록 생성(`DEMO_INTENTS` 맨 끝) |
| 2 | 로컬(커밋 전) | `npm run verify` = lint → typecheck → `demo:audit:check` → `npm test`(커버리지) → `test:e2e` → `check:bundle` | 새 시험 폴더(server·memory·web), `PATH_TARGETS` 두 곳(22 → 24), 끝-끝 `tests/e2e/u15-plugin-records/settings.spec.ts` |
| 3 | `main` 커밋·푸시 | `git commit` 한 번(`u15-plugin-records: …`), `git push origin main` | — |
| 4 | GitHub Actions | `ci.yml`(Node 22·24 `npm run verify`, `npm audit --audit-level=high`) | 바뀌지 않음 |

- 워크플로 파일은 고치지 않는다. 새 실행 의존이 없으므로 `npm audit` 결과도 바뀌지 않는다.
- 푸시 뒤 실패하면 고치는 커밋을 따로 남긴다(team.md, 예: `tests: …`, `CI fixes: …`).
- 시간 제한 시험(성능)이 CI에서 흔들리면 한도를 올리지 않고 측정을 안정시킨다(team.md).

## Assumptions & Open Questions

- [assumption] 성능·메모리 시험은 지금처럼 `npm test` 안의 각 Vitest 프로젝트에서 돈다(별도 CI 작업 없음).
