**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

검토 범위: 단위 u16-plugin-adoption의 Code Generation 결과. 직접 확인한 것은 `judge.ts` 전문, `index.ts`·`routes.ts`·`governance.ts` 차이, 설정 파일 차이, 캡처 회귀 시험, 이동된 기존 시험의 단언 수, 번들 실측이다. 실행한 명령: U16 시험과 관련 구성 시험 13개 파일(94개 시험) 통과, `vite build` 후 `node scripts/check-bundle.mjs`.

### Major

없음.

### Minor

1. 적용 현황 칸의 "켜짐(선택 없음=전부)" 괄호 문구가 표 칸에서 빠지고 펼친 근거 줄에만 나온다. 승인된 상호작용 명세 107행과 시안 4.2의 칸 문구와 다르다. 계약을 늘리지 않으려는 이유는 타당하나, 요청자가 체크포인트에서 받아들여야 한다(조정자가 알리기로 함).
2. 청크 `governance-plugins` 한도 61,440B가 실측 15,460B의 약 4배라 회귀를 늦게 잡는다. 설계 제안값 그대로이며 유지하기로 했으므로 참고 사항이다.
3. 전후 단언 수 표기는 증감이 모두 맞지만 계수 규칙이 없었다. 조정자가 규칙 한 줄을 적었다고 알렸다.
4. U9 `trace-scale.test.ts`의 perf 그룹 이동은 한도·단언 불변이라 team.md 규칙에 맞는다. U9 경로별 95% 유지는 조정자가 verify의 29곳 통과로 확인했다고 알렸다.

### 확인된 사항

- **BR126 판정표 6줄**: `judgeAdoptionCell`이 첫 일치 순서로 판정한다. 이름은 정확 일치다. `record-unreadable`은 `harness.json`·도장 읽기 실패에서만 나오고, `stage-graph` 실패는 상태를 바꾸지 않는다. 버전 축은 항목이 정확히 1개일 때만 same/diff이고 `source-changed`는 없다. `records-disagree`는 양방향이며 프로젝트 × 플러그인당 1회만 센다.
- **쿼리 없음 바이트 동일**: `UNKNOWN_REASONS` 네 값과 `emptyReasons()` 네 키가 유지된다. 고정 응답 시험은 `res.text`를 파일 문자열과 `toBe`로 비교하는 진짜 바이트 비교이고, 캡처 파일은 `.prettierignore`에 등록돼 있다.
- **지연 메모(M-1)**: `build()`는 판정을 하지 않고 슬롯만 비운다. 키별 Promise를 공유하며 세 경로가 같은 메모를 읽는다. `aidlcBuilds` 계수 시험이 타당하다.
- **거절된 Promise 수정 재확인(m-2 반영)**: `index.ts`의 `aidlcOf`가 `slot` 객체를 따로 잡고 `promise.catch`에서 `this.aidlcSlot === slot`일 때만 비운다. 다른 키로 교체된 슬롯은 건드리지 않아 타당하다. catch 핸들러가 호출자의 await보다 먼저 등록돼 거절 직후 슬롯이 비워진 뒤 호출자가 오류를 받는다. 추가된 시험 "does not keep a failed computation on the slot"은 같은 키로 깨진 뷰를 넣어 거절과 `aidlcSlot === null`을 확인하고, 정상 뷰의 재요청과 HTTP 200까지 확인해 회귀를 실제로 잡는다. 내부 필드를 직접 읽는 시험이라는 점만 참고한다.
- **계수 규칙(m-4 반영)**: 코드 요약에 규칙을 적었다는 보고를 받았다. 이번 재검토에서 코드 요약 파일은 다시 읽지 않았다.
- **경계·보안**: 새 파일에 `child_process`·파일 읽기가 없고 새 경로는 GET 하나(`cache-control: no-store`)다. 잘못된 kind는 스키마로 400이 된다. `demo/` 변경은 없다.
- **번들 실측**: 진입 701,877B(한도 709,610B), 청크 15,460B(한도 61,440B)로 일치한다. `PATH_TARGETS`는 29곳이다.
- **시험 품질**: `judge.test.ts`가 6줄 전 조합과 경계를 구체적 값으로 확인한다. `assert true` 류는 없다.
- **스크래치 파일**: 지난 검토에서 빌드 로그를 `/tmp/x`에 둔 것은 규칙 위반이었다. 이후 로그는 만들지 않았다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/refined-mockups/interaction-spec.md > 107행 적용 상태 표 (구현: src/web/u6-governance/plugins-tabs/AdoptionCell.tsx) | "켜짐(선택 없음=전부)" 괄호가 표 칸에서 빠지고 펼친 근거 줄에만 나온다. 승인된 상호작용 명세와 시안 4.2의 칸 문구와 다르다. | 요청자가 체크포인트에서 이 이동을 받아들이거나, 짧은 칸 줄에 선택 필드를 추가하는 계약 변경을 택한다. | New |
| R-02 | Minor | scripts/check-bundle.mjs > GOVERNANCE_PLUGINS_LIMIT_BYTES | 청크 한도가 실측의 약 4배라 청크 회귀를 늦게 잡는다. 유지하기로 했으며 설계 제안값이다. | 없음(참고). 다음 단위에서 조일지 판단한다. | New |
| R-03 | Minor | src/server/u6-governance/index.ts > Governance.aidlcOf | 반영 확인: 거절된 약속이 슬롯에 남던 문제는 `promise.catch`에서 그 슬롯만 비우도록 고쳐졌고 회귀 시험이 추가됐다. 수정은 타당하다. | 없음. | New |
