**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: `construction/u20-trace-chain/infrastructure-design/` 의 `cicd-pipeline.md`(주), `infrastructure-specification.md`, `monitoring-design.md`, `traceability.json`. 실제 `package.json`, `.github/workflows/ci.yml`, `vitest.config.ts`, `playwright.config.ts`, `scripts/check-bundle.mjs`와 대조했다.

### 확인한 사실 (결함 없음)

1. **verify 체인 정확성**: `package.json`의 `verify`는 `lint && typecheck && demo:audit:check && npm test && test:e2e && check:bundle`이고, `ci.yml`은 Node 22·24 매트릭스로 같은 `npm run verify`와 별도 `npm audit --audit-level=high` 작업을 돌린다. cicd-pipeline.md 단계 1·3의 서술과 일치한다.
2. **PATH_TARGETS 수치**: `vitest-config.test.ts`는 현재 `toHaveLength(27)`이다. 27→28 동기화 주장은 정확하다. 소유자는 `[u20-trace-chain]`이고, 이는 team.md의 "자기 시험만으로 경로 전체를 덮는 단위" 규칙에 맞다.
3. **묶음 한도**: `ENTRY_GZIP_LIMIT = 678_890 + 30_720 = 709,610`이고, U19 최종 진입 704,598B와의 차이는 5,012B다. infrastructure-specification.md의 수치는 모두 맞다.
4. **e2e 위치**: `playwright.config.ts`의 `testDir: 'tests/e2e'`는 재귀이므로 `tests/e2e/u20-trace-chain/`에 설정 변경이 필요 없다는 주장이 맞다.
5. **team.md 부합**: 트렁크 `main` 직접 커밋, 작업 단위 이름의 커밋 하나, 푸시 후 Actions 확인, 푸시 뒤 실패는 별도 이름의 fix-forward 커밋, 한도를 올리지 않고 측정을 안정시키는 규칙, 로컬 `127.0.0.1` 실행, 태그 규칙을 어기는 곳이 없다. 새 의존·새 환경이 없으므로 `monitoring-design.md`가 경보·SLO를 두지 않는 것도 Deployment 항목과 맞다.
6. **되돌리기 주장**: 새 라우트·새 쓰기·저장소(storage) 사용이 없고 `traceState`는 파생 선택 필드다. 직전 커밋 체크아웃으로 되돌려도 남는 상태가 없으므로 양방향 안전하다는 주장은 방어 가능하다.
7. **추적성 OK/N-A 구분**: OK는 NFR10.201, NFR11.201, NFR4.201, NFR5.201, NFR9.201이고 각각 실제 대응 절이 있다. 프로세스 내부 파생 값과 렌더링 규칙인 NFR1.201, NFR1.202, NFR2.201, NFR2.202, NFR1.204, NFR1.205, NFR6.201, NFR6.204, NFR6.202는 인프라와 무관하므로 N/A가 대체로 타당하다.

### Critical

없음.

### Major

없음.

### Minor

- **m1 — 구현 중간 번들 실측 단계 없음** (`cicd-pipeline.md` > 단계 표). U19는 단계 0에서 `npm run build && node scripts/check-bundle.mjs`로 일찍 실측했다. U20은 진입 한도까지 5,012B이고 목표 순증가가 +1,000B 이하라 위험은 낮다. 그래도 문구 키(ko·en)를 더한 직후 실측 단계가 없으면 초과가 `verify` 마지막 단계에서야 드러난다. 선택 사항으로 한 줄 추가를 권한다. 현재 문서는 "전후 실측 기록"만 말한다.
- **m2 — 전후 실측 기록의 근거가 인프라 문서에서 이어지지 않음** (`cicd-pipeline.md` 단계 1의 `trace-scale` 전후 `prebuildMs` 기록; `traceability.json` > NFR1.201, NFR1.202). 기존 `tests/u9-traceability/server/trace-scale.test.ts`가 verify에서 이미 돈다. U20은 읽기 시점 판정을 더하므로 이 시험이 NFR1.201·1.202의 CI 증거다. 그런데 두 ID가 "no infrastructure"로 N/A 처리되어 CI 증거가 추적성에 나타나지 않는다. 가능하면 "검증은 `npm run verify`의 trace-scale 시험(cicd step 1)"처럼 참조를 더하거나, N/A 사유에 이 사실을 적는다. 또 `prebuildMs`를 어디에 기록하는지(코드 요약인지)는 명시하는 편이 낫다.
- **m3 — 단계 2의 확인 항목 대비 문구** (`cicd-pipeline.md` 단계 2). `chain/**` 무변경 확인이 "단위 시작 HEAD 기준 diff"로 적혀 있다. 이 단위는 `src/server/u9-traceability/trace-state.ts`를 새로 더하므로 U19의 `src/server/` 부재 확인과 반대 방향이다. 의도는 맞지만, 확인 명령을 구체화하면(예: `git diff --stat <단위 시작 커밋> -- chain/`와 `git status --porcelain`에 `chain/` 경로 없음) 코드 요약에 같은 방식으로 기록할 수 있다.
- **m4 — CI 소요 확인 누락** (`cicd-pipeline.md` 단계 2). U19 문서는 `verify` 소요가 30분 한도에 닿는지(약 10분)도 함께 봤다. U20은 시험 폴더와 e2e 명세를 더하므로 같은 확인 한 줄이 있으면 일관된다. 영향은 작다.
- **m5 — 기존 시험 이동 목록의 소유자 표기** (`cicd-pipeline.md` 단계 1, "FD 4절 표" 참조). 이동 대상이 FD 표로만 가리켜져 있어 인프라 문서만으로는 범위를 알 수 없다. `Assumptions & Open Questions`는 "없음"이지만, `tests/u10-visual-kit/server/check-bundle-entry.test.ts` 같은 번들 검사 시험이 문구 키 추가의 영향권인지 확인하라는 U19식 안내는 없다. 영향 가능성은 낮으나 한 줄 확인 문구를 권한다.

### 요약

verify 체인, 숫자(27→28, 709,610B, 여유 5,012B), e2e 재귀 위치, 워크플로 불변, 되돌리기 주장이 모두 실제 코드와 일치한다. 추적성의 OK/N-A 구분도 방어 가능하다. 남은 항목은 실측 단계, 증거 연결, 문구 구체화 수준의 Minor뿐이므로 승인 판단에 걸림돌은 없다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
