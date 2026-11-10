# Reverse Engineering Timestamp

## Run Record

- Date: 2026-11-09
- Commit: 431132612904fb096babcba007cd110281d1d578
- 인텐트: `261109-value-metrics` (가치 파생 지표, brownfield, 저장소 하나 `aidlc-atlas`)
- 종류: **차분 갱신(focused scan)**. 직전 저장 기록(2026-11-07, 커밋 `b4c9bec`, 전체 스캔)의 9개 산출물 구조·톤을 유지하고, 그 뒤 들어온 직전 인텐트 261107-screen-plugins의 U15~U21(커밋 `eb73a4a..HEAD`)이 더하거나 바꾼 절만 고쳤다. 저장소 소스가 전체 스캔 뒤 바뀌었으므로(STALE), Scope of Analysis는 이번 런이 깊게 읽은 범위만 기록하고 이전 전체 스캔 범위(`./`)는 `shallow.paths`로 내렸다.
- 수행: aidlc-developer-agent 혼자. 프로그램·시험·빌드는 실행하지 않았다. 1차 자료: U15~U21 단위 커밋 메시지, `construction/<unit>/code-generation/code-summary.md`(U19는 전문), Build and Test 기록(`build-and-test-summary.md` — 시험 306파일 1,787개 / e2e 133개 / 줄 96.74% / 경로별 95% 32곳 / 진입 703,390B), 그리고 아래 `analyzed.paths`의 실제 코드.
- 이번 런이 깊게 읽은 것: U15~U21이 새로 만든 순수·해석 파일 전부(`plugins.ts`, `harness-plugins.ts`, `adoption/judge.ts`, `plugin-attribution.ts`, `gantt-groups.ts`, `trace-state.ts`, `plugin-spread.ts`, `explorer-panel-state.ts`, `split-panel-owner.ts`), C30 계약 절(`records.ts`), C36 등록 계약(`registry.ts`), 숫자 자리 표(`slots.tsx`), 청크 그룹(`vite.config.ts`), 경로별 커버리지 목표(`vitest.config.ts`). 그 밖의 바뀐 화면·라우트·샘플 데이터는 grep·목록·머리 주석 수준으로 확인했다(아래 shallow).
- 갱신 범위 요약: business-overview(화면 표 U15~U21 반영, 플러그인 카탈로그 두 갈래, 가치 지표 데이터 원천 단락), architecture(새 모듈·지연 청크 8개·분할 패널 C36·판정 흐름, 해소된 개선 기회 정리), code-structure(파일 수 343·새 파일·폴더), api-documentation(C30~C39, 경로 58개), component-inventory(record-reader·U4·U6·U8·U9·app-shell·visual-kit·web-u1·u2·u3·u4·u6·u7·u8·u9·demo-data·test-suites 절), code-quality-assessment(실측 수치·경로 목표 32·억제 6건·450줄 파일 13개·해소 신호), dependencies(화면 가져오기 재측정, 가치 지표 의존 경로), technology-stack(의존 무변경 확인만), 이 파일.
- 범위 밖: AI-DLC 설치와 작업 기록(`.claude/`, `aidlc/`, `aidlc.settings*.json`, `.mcp.json`의 AI-DLC MCP 서버, `.gitignore`의 AI-DLC 구역), `.gitignore`가 무시하는 빌드·의존·결과 폴더(`node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`), 자동 생성 `package-lock.json`, 추적되지 않는 `.DS_Store`.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: value-metrics
fingerprint: bae323fa31c875ae9f7f825dd005582afc0a1e12
analyzed:
  paths:
    - src/server/record-reader/plugins.ts
    - src/server/record-reader/harness-plugins.ts
    - src/server/u6-governance/adoption/judge.ts
    - src/server/u4-decisions-time/timeline/plugin-attribution.ts
    - src/web/u4-decisions-time/timeline/gantt-groups.ts
    - src/server/u9-traceability/trace-state.ts
    - src/server/u8-reports-analytics/plugin-spread.ts
    - src/web/u1-walking-skeleton/explorer-panel-state.ts
    - src/web/app-shell/registry.ts
    - src/web/app-shell/split-panel-owner.ts
    - src/web/u3-hierarchy-people/slots.tsx
    - src/shared/contracts/records.ts
    - vite.config.ts
    - vitest.config.ts
  components:
    - record-reader
    - server-u4-decisions-time
    - server-u6-governance
    - server-u8-reports-analytics
    - server-u9-traceability
    - shared-contracts
    - app-shell
    - web-u1-walking-skeleton
    - web-u3-hierarchy-people
    - web-u4-decisions-time
shallow:
  paths:
    - ./
```
