# 신뢰성 설계 — U43 u43-space-status-glossary

> 입력: 이 단위 NFR 요구 `nfr-requirements/reliability-requirements.md`(NFR6.431~6.435), 기능 설계 BR433·BR435·BR438, 계약 C49·C58, 지금 코드 `src/server/u11-briefing/anomalies/service.ts`(`withStableSnapshot`, `RETRY`, `staleAsOfByProject`), `src/server/u11-briefing/briefing/{key,cache-codec}.ts`, `src/web/app-shell/LazyPlace.tsx`.

| ID | 설계 | 판정 |
|---|---|---|
| RD-1 (NFR6.431) | `spaceStatuses()`는 `anomalies()`처럼 `withStableSnapshot(() => this.attemptSpaces(...))`로 감싼다. 시도 하나 안에서 메모 칸(PD-1)을 얻고, 스냅샷 id가 바뀌면 `RETRY`다. 다시 시도 횟수와 소진 오류(`AnomaliesRetryError` 409)는 U32 그대로다. | 서비스 시험: 늘 다른 id → 409, 한 번 바뀐 뒤 같아짐 → 성공 |
| RD-2 (NFR6.432) | `stale`은 스페이스의 프로젝트가 `staleAsOfByProject(snapshot)`에 있으면 참이다. 스페이스 → 프로젝트는 스냅샷의 스페이스 기록에서 찾는다(스페이스는 프로젝트 하나에 속함). 출처가 전부 실패해도 스냅샷은 마지막 정상 데이터다(U31). 그래서 200 응답이 나오고, 모든 스페이스가 stale이다. | 서비스 시험 둘(하나 실패, 전부 실패) |
| RD-3 (NFR6.433) | 카드 자리는 `LazyPlace`(청크 실패 → 한 줄 + [다시 시도])와 `useResource`(요청 실패 → 한 줄 + [다시 시도]) 두 겹이다. 대시보드의 다른 자리는 각자 그린다. 풀이 펼침의 실패는 펼침 안에만 보인다(PD-4). | 화면 시험 셋(청크 실패, 요청 실패, 풀이 실패) |
| RD-4 (NFR6.434) | 캐시 열쇠는 `packHash`를 담고, `packHash`는 `schemaVersion`과 사실 전부의 해시다(`key.ts`). 판 3이 되면 옛 판 항목은 적중하지 않는다. 코덱 판은 2 그대로다(근거 줄 termId를 저장하지 않음). 그래서 디스크 파일은 옛 앱·새 앱이 모두 읽는다. 다만 열쇠가 달라 서로 적중하지는 않는다. | U33 키 시험(판 기대값 이동), 코덱 시험 그대로 |
| RD-5 (NFR6.435) | `termOf(source)`는 대응 표의 id가 `GLOSSARY` id 집합에 없으면 `undefined`를 돌려준다. 던지지 않는다. 대응 표 ⊂ 용어집은 순수 시험이 단언한다. | 순수 시험 둘 |
