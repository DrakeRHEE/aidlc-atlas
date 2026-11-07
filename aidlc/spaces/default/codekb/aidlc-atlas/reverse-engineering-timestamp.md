# Reverse Engineering Timestamp

## Run Record

- Date: 2026-11-07
- Commit: b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8
- 인텐트: `261107-screen-plugins` (classic, Standard 깊이, brownfield, 저장소 하나 `aidlc-atlas`)
- 종류: 전체 다시 스캔(full rescan). 이전 저장 기록(2026-11-05, 인텐트 `value-visualization`)을 통째로 바꾼다. 스냅샷 경로 `./`.
- 수행: aidlc-developer-agent 혼자(코드 스캔과 정리를 함께, 협업자 꺼짐). 프로그램·시험·빌드는 실행하지 않았다. 이전 저장 기록은 방향을 잡는 데만 읽었다.
- 범위 밖: AI-DLC 설치와 작업 기록(`.claude/`, `aidlc/`, `aidlc.settings*.json`, `.mcp.json`의 AI-DLC MCP 서버, `.gitignore`의 AI-DLC 구역), `.gitignore`가 무시하는 빌드·의존·결과 폴더(`node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`), 자동 생성 `package-lock.json`, 추적되지 않는 `.DS_Store`.
- 깊이 메모: 이번 인텐트가 닿는 영역(앱 틀과 분할 패널, VisualKit 카드, U1 탐색, U3 대시보드, U4 상세 탭·간트, U6 카탈로그·적용 판정 서버와 화면, record-reader의 하니스·플러그인 읽기와 상태 파일·감사 기록 해석, source-registry 출처 종류, U7 시연 장면, 샘플 데이터 모양, 설정·CI)은 파일을 열어 읽었다. 나머지는 머리 주석·내보내는 이름·라우트 목록·가져오기 관계로 훑었고, 아래 `shallow.paths`에 사람이 읽도록 적었다.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: screen-plugins
fingerprint: 8cff942b18d7666b161096f00cb2cc3254b54a55
analyzed:
  paths:
    - ./
  components:
    - server-main
    - http-boundary
    - record-reader
    - snapshot
    - reread-manager
    - app-settings
    - source-registry
    - server-u1-walking-skeleton
    - server-u2-ingestion
    - server-u3-hierarchy-people
    - server-u4-decisions-time
    - server-u5-cost
    - server-u6-governance
    - server-u7-demo
    - server-u8-reports-analytics
    - server-u9-traceability
    - shared-contracts
    - shared-time-rules
    - app-shell
    - visual-kit
    - api-client
    - web-u1-walking-skeleton
    - web-u2-ingestion
    - web-u3-hierarchy-people
    - web-u4-decisions-time
    - web-u5-cost
    - web-u6-governance
    - web-u7-demo
    - web-u8-reports-analytics
    - web-u9-traceability
    - demo-data
    - build-scripts
    - test-suites
    - ci-workflow
shallow:
  paths:
    - src/server/reread/
    - src/server/app-settings/
    - src/server/source-registry/git/
    - src/server/u2-ingestion/
    - src/server/u3-hierarchy-people/
    - src/server/u4-decisions-time/
    - src/server/u5-cost/
    - src/server/u7-demo/
    - src/server/u8-reports-analytics/
    - src/server/u9-traceability/
    - src/shared/time-rules/
    - src/web/api/
    - src/web/u2-ingestion/
    - src/web/u5-cost/
    - src/web/u8-reports-analytics/
    - src/web/u9-traceability/
    - scripts/
    - tests/
    - demo/people-mapping.json
    - demo/workspaces/billing/
    - demo/workspaces/insights/
    - demo/workspaces/sandbox/
```
