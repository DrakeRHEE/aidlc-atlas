# 기술 선택 — u24-value-dashboard

> 입력: codekb `technology-stack.md`(기존 스택), `inception/requirements-analysis/requirements.md`(NFR10·NFR11), `construction/u24-value-dashboard/functional-design/frontend-components.md`.

새 기술 선택이 없다 — 기존 스택(React + Cloudscape, Vitest web/server, Playwright + axe) 안에서 새 화면 폴더 하나를 더한다.

| 결정 | 선택 | 근거 |
|---|---|---|
| 새 화면 폴더 | `src/web/u10-value-insights/`(ValueInsightsScreens) | 도메인 설계 ADR-002 — 자리 등록으로 전달 |
| 요청 훅 | u10 전용 훅(모듈 캐시 중복 억제) — 기존 useRequest 재사용 안 함 | 오류 경로(부품 안 문구)와 1회 상한이 기존 훅과 다름(FD 검토 R-05) |
| 문장 조립 | `lead-template.ts` 순수 파일 — PATH_TARGETS 후보 | 신설 순수 파일 100% 선례 |
| 자리 스키마 확장 | app-shell registry에 card-list 목록 등록 최소 추가 | C42 소유 규칙(스키마는 registry, 작업은 U24) |
| 최대 폭 | ShellLayout 선택 속성(대시보드만 1440) | FD 검토 R-06 |
| 새 의존 | 없음 — `package.json`·`package-lock.json` 불변 | NFR10 |

## Assumptions & Open Questions

- 없음.
