# 기술 선택 — U20 추적 사슬 트리

> 입력: 이 단위의 `functional-design/`, `vitest.config.ts`(PATH_TARGETS 27곳), team.md, C38.

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.202 | 새 실행 의존 0개. 판정은 TypeScript 순수 함수, 화면은 기존 TraceTree·TraceGauge·Cloudscape 부품 재사용. 펼침 영역은 표 아래 라벨 영역(전폭 줄 상세 없음 — FD 2절) | NFR10 |
| NFR11.202 | 코드 위치: `src/server/u9-traceability/trace-state.ts`(새, chain 밖 — **경로 술어와 판정 둘 다 이 파일**, 검토 m2), `index.ts`(캐시 네 경로 배관 — hasCodeGenTraceability만 캐시, completed는 응답 시점 평가: NFR6.204)·`routes.ts`(응답 채움), `src/shared/contracts/trace.ts`(선택 필드·enum), 화면 `src/web/u9-traceability/{TraceListPage.tsx, TraceTab.tsx, TraceSummaryLine.tsx}` | NFR11, components.md |
| NFR9.201 | 시험: server — 판정 순수 함수(경계 포함), index 네 경로 일치, routes 응답 값. web — 목록 토글·펼침(게이지·트리·링크), 표면별 not-yet 표시, 실패 격리, storage 0. e2e — `tests/e2e/u20-trace-chain/`: 줄 펼침 흐름·키보드·링크 이동, 샘플 not-yet 줄, axe 라이트·다크 × (펼침 전·후·not-yet). 폴더 `tests/u20-trace-chain/{server,web}/` include 추가. 기존 시험 이동은 FD 4절 표(단언 수 유지) | team.md, NFR7 |
| NFR9.202 | 경로별 95%: `src/server/u9-traceability/trace-state.ts`를 `PATH_TARGETS` [u20-trace-chain] 소유로 추가(27 → 28). `chain/**` 소유자 목록 불변. **`tests/u10-visual-kit/server/vitest-config.test.ts`의 `toHaveLength(27)` 기대값을 28로 동기화**(값만, 이유는 코드 요약 — 검토 m1) | NFR9, team.md 소유 단위 규칙 |
| NFR7.201 | 호환(전용 행): `TRACE_*_REQUIRED_FIELDS` 상수 불변, routes.test의 정확 일치 단언 2곳은 "필수 전부·순서 + traceState 허용"으로 값만 이동(FD 4절 — 확인 내용 유지). 샘플 `261020-refund-automation` 줄 표시 변화는 기대값만 갱신. 시연 8장면 무영향(추적 장면 선택자 불변 확인) | NFR7, team.md |
| NFR3.201 | 접근성: 토글 버튼 `aria-expanded`·`aria-controls`, 펼침 영역 라벨, 트리 키보드 그대로, axe 등급 무관 0건 — 상태 열거(검토 m8): 라이트·다크 × {목록 접힘, traced 줄 펼침, `not-yet` 줄 펼침(샘플 `261020-refund-automation`)}. 기존 추적 탭 axe 그대로 통과 | NFR3, team.md |
| NFR8.201 | 새 문구 ko·en: 대기 문구(`u9.state.notYet*`), 목록 열 문구, 전체 상세 보기 링크 | NFR8 |

## Assumptions & Open Questions

- [assumption] index.ts 배관(네 경로)은 기존 캐시 구조의 필드 추가뿐이라 PATH_TARGETS 신규 대상이 아니다(전체 80%로 덮음).
