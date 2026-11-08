# 비기능 요구사항 질문 — U17 간트 플러그인 단계·페이즈 묶음

> 입력:
> - 이 단위의 `functional-design/`(BR129~BR130 — 슬러그 귀속, `GanttModel.groups` 묶음, 막대 없는 계획된 플러그인 행, 지난 시험 이동)
> - `inception/requirements-analysis/requirements.md`(NFR1 지난 목표, NFR2 보안, NFR3 접근성, NFR5 조회 전용, NFR6 견고성, NFR7 응답 모양·열거 확장만, NFR8 ko·en, NFR9 커버리지·경로별 95%, NFR10 묶음 한도, NFR11 경계)
> - 지난 U11 간트 시험: `tests/u11-intent-detail/server/gantt-perf.test.ts`(500 실행 → 행 생성 중앙값 로컬 20ms·CI 40ms), `tests/u11-intent-detail/web/gantt.test.tsx`(단언 34), `server/gantt-rows.test.ts`(단언 22)
> - 실측: 진입 묶음 701,877B(한도 709,610B, 여유 7,733B — U16 뒤)
> - 지금 코드: `gantt-rows.ts`(95% 소유자 `[u11-intent-detail]`), `GanttTimeline.tsx`, `src/server/u4-decisions-time/index.ts`(`intentsOf`·`IndexSlot.timelines` 캐시), U15의 `pluginStageNodes`
>
> 묻지 않고 정해 두는 것(앞 단계·지난 값 그대로):
> - 귀속은 스냅샷 파생이고 새 파일 읽기가 없다(BR129.1) — 새 읽기 상한·경로 안전 항목이 생기지 않는다(NFR2·NFR5는 지난 값 그대로).
> - 응답 확장은 선택 필드 둘(C35)뿐이고 `DECISIONS_REQUIRED_FIELDS`는 불변(NFR7).
> - 묶기는 `buildGanttRows` 안의 한 번 더 도는 순수 계산이고, 지난 성능 시험(500 실행, 로컬 20ms·CI 40ms)이 그대로 기준이다 — 한도를 올리지 않는다.
> - axe 등급 무관 0건 라이트·다크(team.md), 새 문구 ko·en, 플러그인 색은 라이트·다크 3:1(시안).
> - `/trace`·간트 화면은 지금 묶음 배치를 그대로 둔다(U17은 새 지연 청크를 만들지 않는다 — 고치는 파일이 모두 기존 진입·지연 경계 안).

## Questions

없음. 새 한도·수치가 없고, 바뀌는 것은 전부 지난 값·계약·설계가 확정했다. 두 가지만 NFR 요구사항으로 적어 둔다(질문이 아니라 결정): 묶기를 더한 뒤에도 지난 간트 성능 한도를 그대로 쓴다는 것과, `gantt-rows.ts`의 경로별 95% 소유자에 U17을 더하는 조건이다.

## Assumptions & Open Questions

- [assumption] 묶음 접기 상태는 화면 안 상태라 서버·저장소 비용이 없다(새 성능 목표 없음).
