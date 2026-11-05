# Reverse Engineering Timestamp

## Run Record

- Date: 2026-11-05
- Commit: b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e
- 인텐트: `261104-value-visualization` (classic, Standard 깊이)
- 종류: 저장 기록이 없던 저장소의 전체 스캔(NO_STORE → full). 스냅샷 경로 `./`.
- 수행: aidlc-developer-agent 혼자(코드 스캔과 아키텍처 정리를 함께). 프로그램·시험·빌드는 실행하지 않았다.
- 범위 밖: AI-DLC 설치와 작업 기록(`.claude/`, `aidlc/`, `.mcp.json`, `aidlc.settings*.json`, `.gitignore`의 AI-DLC 구역)과 `.gitignore`가 무시하는 빌드·의존·결과 폴더(`node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`). 자동 생성 `package-lock.json`은 열지 않았다. 맥락으로 이전 인텐트의 `contract-summary.md` C14 절 한 파일만 읽었다.
- 깊이 메모: 이 인텐트가 닿는 영역(record-reader, 공유 계약, 시간 규칙 진입, 앱 틀, U1·U3·U4 화면, 서버 시작·HTTP 경계·U4 라우트, 설정·CI)은 파일을 열어 읽었고, 나머지는 머리 주석·내보내는 이름·라우트 목록으로 훑었다. 훑은 영역은 아래 `shallow.paths`에 사람이 읽도록 적었다.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: value-visualization
fingerprint: 0449117a3707491a666ac9469927869066b99c60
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
    - shared-contracts
    - shared-time-rules
    - app-shell
    - api-client
    - web-u1-walking-skeleton
    - web-u2-ingestion
    - web-u3-hierarchy-people
    - web-u4-decisions-time
    - web-u5-cost
    - web-u6-governance
    - web-u7-demo
    - web-u8-reports-analytics
    - demo-data
    - build-scripts
    - test-suites
shallow:
  paths:
    - src/server/u1-walking-skeleton/
    - src/server/u2-ingestion/
    - src/server/u3-hierarchy-people/
    - src/server/u4-decisions-time/timeline/
    - src/server/u5-cost/
    - src/server/u6-governance/
    - src/server/u7-demo/
    - src/server/u8-reports-analytics/
    - src/server/snapshot/
    - src/server/reread/
    - src/server/app-settings/
    - src/server/source-registry/
    - src/web/u2-ingestion/
    - src/web/u5-cost/
    - src/web/u6-governance/
    - src/web/u7-demo/
    - src/web/u8-reports-analytics/
    - tests/
    - scripts/
    - demo/
    - eslint.config.js
```
