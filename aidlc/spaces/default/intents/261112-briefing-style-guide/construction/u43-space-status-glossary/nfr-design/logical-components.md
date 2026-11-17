# 논리 구성 요소 — U43 u43-space-status-glossary

> 입력: 이 단위 NFR 요구 전부, 기능 설계 `functional-design/functional-spec.md`(1절 범위표), 계약 C49·C50·C55·C59·C61·C62, 이 단계의 다섯 설계, 지금 코드.
>
> 새 프로세스·저장소·바깥 호출은 없다. 서버 경로 하나, 공유 순수 파일 둘, 웹 부품 셋이 늘 뿐이다.

| ID | 파일(새/변경) | 종류 | 하는 일 | 소유·경계 |
|---|---|---|---|---|
| LC-1 | `src/server/u11-briefing/anomalies/space-status.ts`(새, 순수) | 서버 순수 | 막힘·수·첫 특이점·오래됨·정렬(BR431~BR435.3) | U43, PATH_TARGETS 95%, detect.ts 순수 블록 |
| LC-2 | `anomalies/service.ts`(변경) | 서버 | 메모 칸에 `spaceCounts`·`spaces`·결과를 담고 `pending` 공유(PD-1), `spaceStatuses()` | U32 소유. U43이 분기를 더하므로 U43 시험이 새 분기를 덮는다 |
| LC-3 | `anomalies/routes.ts`(변경) | 서버 | `GET /anomalies/spaces`(SD-1) | U32 소유 |
| LC-4 | (바꾸지 않음) `src/server/main.ts`, U3 디렉터리 | - | 스페이스 목록은 스냅샷의 `spacesOf`에서 얻는다(PD-1). 새 문 없음 | - |
| LC-5 | `src/shared/glossary/glossary.ts`(새, 순수) | 공유 | `GLOSSARY { marker, terms[6] }` | U43, 95%, 새 순수 블록 |
| LC-6 | `src/shared/glossary/term-of-source.ts`(새, 순수) | 공유 | 출처 → termId 표, `termOf` | U43, 95% |
| LC-7 | `src/shared/contracts/{anomalies,briefings}.ts`(변경) | 계약 | C49 형, `termId?` 둘 | 더하기만 |
| LC-8 | `briefing/fact-pack.ts`, `briefing/service.ts`(변경) | 서버 | 사실 termId·판 3, 근거 줄 termId | U33 소유. 부르는 줄만 |
| LC-9 | `src/web/app-shell/visual/GlossaryPopover.tsx`(새) | 웹 진입 | 단추·펼침·지연 불러오기 기억(PD-4, SD-5) | visual-kit(C61) |
| LC-10 | `src/web/app-shell/visual/glossary-text.tsx`(새) | 웹 청크 `glossary` | 표를 읽어 termId·언어의 한 줄 | 웹에서 `glossary.ts`를 가져오는 유일한 파일 |
| LC-11 | `visual/{HeroMetricCard,MetricCard}.tsx`(변경) | 웹 진입 | `labelAddon?` | U38 소유. 높이 그대로 |
| LC-12 | `src/web/u8-reports-analytics/HeroSlot.tsx`(진입), `src/web/u10-value-insights/boundary.tsx`의 `LeverageCellFrame`(진입, `labelRef` 스팬 밖), `GovernanceAssuranceCard.tsx`(`value-insights` 청크, `Header` `info` 자리)(변경) | 웹 | 단추 호출 | 각 소유 단위 파일, 단추만 |
| LC-13 | `src/web/u11-briefing/anomalies/TeamStatus.tsx`(새), `boundary.tsx`·`register.ts`(변경), `briefing/BriefingSentence.tsx`(변경) | 웹 청크 `anomalies`/`briefing` | 카드, 자리 등록, 근거 줄 단추 | U43 |
| LC-14 | `src/web/u3-hierarchy-people/{slots.tsx,Dashboard.tsx}`(변경) | 웹 진입 | 자리 id 한 줄, 맨 아래 자리 | web-u3 |
| LC-15 | `eslint.config.js`, `vitest.config.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`(변경) | 도구 | 경계 둘(SD-4), PATH_TARGETS 81 → 84, `glossary` 그룹, `GLOSSARY_*`·진입 표지 | 메시지 수와 이유를 코드 요약에 |
| LC-16 | `tests/u43-space-status-glossary/**`, U32 perf 파일 항목, e2e 명세 하나 | 시험 | 순수·서비스·라우트·화면·e2e | 바깥 호출 없음 |

**실패 영역**

| 실패 | 닿는 곳 | 닿지 않는 곳 |
|---|---|---|
| `/anomalies/spaces` 실패 | 팀 상황 자리 | 히어로, 조직 표, 특이점 개수 |
| `anomalies` 청크 실패 | 그 청크의 자리들(개수·카드) | 다른 자리 |
| `glossary` 청크 실패 | 펼침 안 | 지표 숫자·라벨 |
| 출처 일부 실패 | 그 스페이스 카드의 오래됨 줄 | 다른 스페이스 |

**공유 자원**
- U32 특이점 메모 칸 둘을 `/anomalies`와 함께 쓴다.
- 브리핑 캐시 열쇠는 판 3이 되어, 각 범위의 브리핑을 한 번 다시 만든다.
