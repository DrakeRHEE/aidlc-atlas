# 관측 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`observability-requirements.md(NFR6.54~NFR6.56), security-requirements.md(NFR2.36), U5 `observability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR6.54 `catalog-saved` | `routes.ts`가 쓰기 처리 끝(성공·거절 모두)에 `logger.info({ event: 'catalog-saved', mode, action, entries, status, ms }, 'catalog-saved')`. 이름·내용 없음 |
| NFR6.55 `plugin-status-*` | `index.ts`가 판정을 만든 뒤 걸린 시간을 재고 500ms 넘으면 warn `plugin-status-slow`, 아니면 debug `plugin-status-built`(projects, entries, lines, unknownLines, ms) |
| NFR6.56 meta 수 | `/catalog` meta `droppedEntries`, `/plugin-status` meta `unknownByReason`(이유별 확인 불가 줄 수, 전체 기준). 화면은 0보다 크면 표 위 한 줄 |

수집기·경보·대시보드 서버는 없다(U1~U5와 같음).

## Assumptions & Open Questions

None.
