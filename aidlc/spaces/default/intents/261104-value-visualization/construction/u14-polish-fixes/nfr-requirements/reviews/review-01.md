## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/security-requirements.md > NFR2.51 | 같은 문장 안에서 서로 어긋난다. "비었거나 50개·8,000자 넘으면 400"이라고 하면서 "빈 조각 버림"이라고도 쓴다. 근거로 든 지난 U5 일괄 경로(`src/server/u5-cost/routes.ts`의 `splitKeys`)는 빈 조각을 버리지 않고 400으로 거절한다. 이대로면 `?keys=a,,b`의 기대 결과(200 또는 400)가 시험으로 정해지지 않는다. | "빈 조각 버림"을 "빈 조각은 400(`details.fields`에 `keys`만)"으로 고치거나, 버리기로 정했다면 `splitKeys`와 다른 점이라고 밝히고 시험 벡터(`a,,b`, 끝 쉼표)를 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/tech-stack-decisions.md > NFR3.51 (상대 시간 툴팁) 및 NFR10.52 | 상대 시간 툴팁은 Cloudscape Popover 대신 직접 그린 상자이고 포커스·마우스로 바로 열린다. 그런데 NFR3.51은 axe 0건과 포커스 가능만 요구한다. 호버·포커스로 뜨는 내용에 필요한 조건(Esc로 닫기, 마우스를 올려도 유지, 직접 닫을 때까지 유지)이 없다. axe는 이 조건을 잡지 못하므로 구현자가 임의로 정하게 된다. | NFR3.51에 툴팁 조건을 추가한다. Esc로 닫힘, 툴팁 위로 포인터를 옮겨도 유지, 포커스를 떠나거나 Esc를 누를 때까지 유지, `aria-describedby` 연결. 확인 방법으로 키보드 시험 항목(포커스→열림→Esc→닫힘)을 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/security-requirements.md > NFR8.51 | "시각은 앱 언어·브라우저 시간대"로 쓰는데, 상류 NFR8은 칸·주·요일 나눔에 서버 시간대를 쓰라고 한다. 표시용 상대 시간·절대 시각에만 해당한다는 한정이 없다. | "표시 전용(상대 시간, 툴팁 절대 시각)에만 브라우저 시간대. 집계 구간 나눔은 서버 시간대 그대로"라고 한정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/security-requirements.md > NFR6.51 | 쪽을 빨리 넘길 때 앞선 요청의 늦은 응답이 현재 쪽의 줄에 덮이는 경우(응답 순서 뒤바뀜)와 요청 취소에 대한 요구가 없다. 상세 이름(NFR6.52)에는 비슷한 요구가 있다. | 쪽·정렬이 바뀐 뒤 도착한 응답은 버린다(요청 취소 또는 key 집합 일치 확인)는 요구와 화면 시험 항목을 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/tech-stack-decisions.md > NFR9.52 | 경로 목표 17→20은 검증된 값이다. `vitest.config.ts`의 `PATH_TARGETS`는 지금 17줄이고 `tests/u10-visual-kit/server/vitest-config.test.ts`가 17을 단언하며, 새 세 줄이 그 단언을 20으로 바꾼다. 다만 `title.ts`와 `list-model.ts`는 `server`(node) 프로젝트에서 돌므로 DOM·React 의존이 없어야 한다는 조건과, 단위 한정 실행(`tests/u14-polish-fixes`)에서도 세 줄이 소유자로 잡힌다는 확인이 없다. | "세 파일은 DOM·React를 가져오지 않는다(ESLint)"와 "`pathTargets(['u14-polish-fixes'])`가 세 줄을 낸다"를 확인 방법에 더한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/performance-requirements.md > NFR10.51 | 기준선과 한도는 맞다. `ENTRY_GZIP_LIMIT`은 678,890+30,720=709,610이고 U13 뒤 703,016이므로 여유는 6,594B다. U14 상한 5,000B는 이 여유 안이고 실현 가능하다. 다만 5,000B를 넘을 때 쓸 대안(지연 묶음으로 옮기기)에 얼마나 줄어드는지 어림이 없고, 한도 대비 남는 여유(1,594B)를 다음 단위가 쓸 수 있다는 점이 적혀 있지 않다. | 지연 묶음 이동 시 예상 절감량을 한 줄 적고, 코드 요약에 실제 증가분과 남은 여유를 기록하도록 확인 방법에 더한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-requirements/security-requirements.md > NFR2.54 | 파비콘의 "스크립트·외부 참조 없는 SVG"를 어떻게 확인하는지가 "정적 파일 검사"로만 적혀 있다. 현재 서버는 `/favicon.ico`를 따로 두지 않아 index.html의 `link rel=icon`이 빠지면 404가 난다. | 검사 내용을 구체화한다(SVG에 `<script>`·`on*=`·`href`/`xlink:href`의 외부 주소·`<foreignObject>`가 없음을 단위 시험으로 단언, 빌드된 index.html에 해시 파일 링크가 있음). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 상류 NFR1~NFR11 대조 (traceability.json) | 11개 모두 OK, 각각 x.51 이상으로 이어짐 | 누락 없음. NFR10 상류 "30KB 증가"는 U14 5,000B가 더 엄격하다. |
| `vitest.config.ts` PATH_TARGETS 개수 | 17줄 | 17→20 주장과 맞다. |
| `scripts/check-bundle.mjs` ENTRY_GZIP_LIMIT | 678_890 + 30_720 = 709,610 | 한도 주장과 맞다. |
| `splitKeys` (U5 일괄 경로) | 빈 조각은 400 | NFR2.51의 "빈 조각 버림"과 어긋난다 (Major). |

### Summary

NFR은 상류 NFR1~NFR11을 모두 덮고 대부분 숫자와 시험 방법이 있어 구현자가 막힘없이 만들 수 있다. 진행률 경로와 파비콘의 보안 설계(일괄 key 제한, 값 되돌리지 않음, no-store, CSP 그대로)도 타당하다. 고칠 것은 둘이다. NFR2.51의 빈 조각 규칙을 U5와 같게 정리하고, 직접 만든 툴팁에 접근성 조건(Esc·유지·연결)을 더한다. 나머지는 Minor다.
