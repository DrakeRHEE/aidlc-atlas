# 기술 선택 — u25-report-chips

> 입력: codekb `technology-stack.md`(기존 스택), `inception/requirements-analysis/requirements.md`(NFR10·NFR11), `construction/u25-report-chips/functional-design/{rules,frontend-components}.md`.

새 기술 선택이 없다 — 기존 스택(Fastify 서버 + React/Cloudscape 화면, Vitest server/web, Playwright + axe) 안에서 기존 응답 두 개에 선택 필드를 더하고 기존 부품을 넓힌다.

| 결정 | 선택 | 근거 |
|---|---|---|
| 히어로 델타 계산 | server-u8 `ValueMetrics.hero()`가 기존 창 함수·계산 함수를 "지금 − 56일"로 한 번 더 부름 — 새 계산 모듈 없음 | BR231.1·231.6, 기존 일관성 규칙 재사용 |
| 델타 모양 | 계약 C40의 `Delta` 재사용 + 선택 필드 `unit` | 새 타입을 만들지 않음 — 칩 입력이 하나(C43 R-02) |
| 칩 부품 | U22 DeltaChip 그대로 + `delta-format`의 pp 표기 | NFR11(공통 부품은 visual-kit 한 곳) |
| 값 옆 자리 | `MetricCard`의 선택 prop `valueAside` — 히어로만 사용 | BR235.2(U18 규격 재구성 없이 자리 하나) |
| 보고 칩 자리 | 기존 `secondary` prop(보조 줄) | 새 자리 없이 높이 +6px(BR235.1) |
| 순수 계산 | 신설 순수 파일 2개(보고 결정표, 히어로 칩·지렛대) — PATH_TARGETS 후보 | 신설 순수 파일 100% 선례 |
| 새 의존 | 없음 — `package.json`·`package-lock.json` 불변 | NFR10 |

## Assumptions & Open Questions

- 없음.
