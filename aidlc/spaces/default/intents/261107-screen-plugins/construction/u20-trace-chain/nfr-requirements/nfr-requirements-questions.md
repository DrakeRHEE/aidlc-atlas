# 비기능 요구사항 질문 — U20 추적 사슬 트리

> 입력:
> - 이 단위의 `functional-design/`(BR123~BR124 — 판정 불리언은 index.ts 캐시 네 경로, 응답은 항상 채움, 표면별 표시 표)
> - `inception/requirements-analysis/requirements.md`(NFR1 지난 목표·U9 규모, NFR7 응답 모양·`*_REQUIRED_FIELDS` 시험, NFR9 커버리지, NFR10 지연 묶음 유지)
> - 지난 U9 규모·메모리 시험(`tests/u9-traceability/server/{trace-scale,memory/trace-memory}.test.ts` — 2,000 인텐트, 목록 5초·/status 250ms, 힙 60MB·피크 200MB)
> - 실측: 진입 묶음 704,598B(한도 709,610B, 여유 5,012B — U19 뒤)
>
> 묻지 않고 정해 두는 것(앞 단계·지난 값 그대로):
> - 판정 함수는 O(파일 수) 한 번(읽기 시점), 요청 시 비용 0(캐시 값) — 새 수치 목표가 필요 없다. 지난 U9 규모·메모리 한도를 그대로 지킨다.
> - 응답 확장은 선택 필드 1개뿐(C38) — 크기·시간 영향 무시 가능.
> - `/trace` 화면은 지연 묶음 유지(unit-of-work 제약). 펼침은 그 intentKey의 C15 1회(기존 요청 재사용).
> - axe 등급 무관 0건 라이트·다크(team.md), 새 문구 ko·en.

## Questions

없음. 새 한도·수치가 없고 모두 지난 값·계약·설계가 확정했다.

## Assumptions & Open Questions

- [assumption] 펼침의 C15 요청은 지난 상세 화면과 같은 요청이라 새 성능 목표를 두지 않는다(화면 이동 1초 목표가 같은 방식으로 덮음).
