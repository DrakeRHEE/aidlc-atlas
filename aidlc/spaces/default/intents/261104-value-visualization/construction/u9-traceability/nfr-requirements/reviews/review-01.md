## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > NFR1.33, Assumptions & Open Questions 둘째 줄; scalability-requirements.md > NFR1.39 | 목록 캐시 없음 2초(로컬)가 실현 가능한지 근거가 없다. 목록 줄 하나(게이지 셋, 끊김 수)를 만들려면 인텐트마다 사슬 전체를 계산해야 하므로(BR92.3, BR92.1), 첫 요청은 인텐트 2,000개의 `construction/` 폴더 목록 읽기와 단계 기록 파일(작은 인텐트 10개 x 1,980 + 큰 인텐트 50개 x 20, 약 21,000개)과 판정 표 읽기를 모두 한다. 지난 `limit.ts`는 출처마다 동시 읽기 2개이고, 문서는 읽기 동시 수와 "미리 만들기 대 첫 요청 때 만들기"를 둘 다 NFR 설계로 미룬다. 파일 수와 동시 수로 한 번이라도 어림하거나 시험 데이터로 재 보지 않아 2초가 맞는지 알 수 없다. 사슬·게이지 계산(약 2,000 x 수 ms)이 동기이면 읽는 동안 같은 Node 프로세스의 다른 요청도 늦어지는데, 지난 U12 리뷰(R-03)가 지적한 같은 점이 이 문서에는 없다. 또 시험은 임시 폴더를 방금 만든 상태(운영체제 파일 캐시가 데워짐)라서 실제 처음 읽기와 다를 수 있다. | NFR1.33 옆에 어림 계산을 적는다(읽기 횟수, 동시 수 가정, 예상 시간). 가능하면 NFR 설계 전에 규모 데이터로 한 번 재서 2초가 맞는지 확인하고, 안 맞을 때의 대안(다시 읽기 뒤 미리 만들기, 목록 줄을 점진적으로 채우기 등)과 그때의 목표 변경 조건을 정한다. 계산이 동기로 도는 시간만큼 다른 요청이 늦어진다는 점과, 첫 표시 3초가 `/trace/intents` 첫 응답 + 화면 그리기를 합쳐도 지켜지는지를 한 줄로 적는다. 시험 데이터를 만든 직후 파일 캐시가 데워진 상태임을 한계로 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/reliability-requirements.md > NFR6.32; scalability-requirements.md > NFR1.39; security-requirements.md > NFR2.32 | 읽기 제한(동시 수, 시간 한도, 중단)의 단위가 모호해 서로 어긋난다. 지난 `record-reader/index.ts`의 `limitFs`·`withTimeout`·`stop()`은 출처 하나를 단위로 하고, 시간이 지나면 그 출처 전체의 읽기를 멈춘다. NFR6.32는 "인텐트 하나 10초"에 "그 인텐트만 영향"을 요구하고, NFR1.39는 "읽기 동시 수는 출처마다"라고 한다. 인텐트마다 따로 제한 도구를 만들면 목록 첫 요청에서 동시 읽기가 출처 한도(2)를 넘고, 출처 제한 도구를 같이 쓰면 인텐트 하나가 시간 초과로 `stop()`될 때 같은 출처의 다른 인텐트 읽기까지 막히거나 그 인텐트 하나의 총 읽기 16MB(NFR2.32)와 10초가 목록 전체(인텐트 2,000개)에 걸리는지 인텐트 하나에 걸리는지 알 수 없다. 개발자가 어느 쪽인지 추측해야 한다. | 제한 단위를 정한다: 동시 수는 출처 전체, 시간 한도·읽기 바이트 한도·중단은 인텐트 하나라면 그렇게 적고, 시간 초과가 `stop()`처럼 출처를 멈추지 않고 그 인텐트의 읽기만 끊는다고 명시한다. 목록 첫 요청 전체의 시간 한도가 있는지(없으면 없다고)도 적는다. 이 구분을 시험하는 항목(한 인텐트 읽기가 늦어도 같은 출처의 다른 인텐트 줄은 정상)을 NFR6.32 확인 방법에 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > NFR1.31, NFR1.32; observability-requirements.md > NFR6.38 | 끝-끝 시간 목표의 재는 범위와 CI 값이 정리되지 않았다. NFR1.31은 서버 응답만 "로컬 500ms, CI 1초"로 적고 끝-끝 1초의 CI 값은 없는데, NFR6.38은 CI에서 한도를 두 배로 한다고 하여 끝-끝 1초가 CI에서 2초인지 1초인지 알 수 없다. NFR1.32의 100ms는 "누른 순간부터 자식 줄이 보일 때까지"인데 C16 요청이 필요한 줄(둘째 층)에서 서버 30ms에 응답 전달·그리기를 더한 값이 100ms 안인지, 100ms가 C15에 자식이 이미 있는 줄에만 적용되는지 분명하지 않다. 사슬이 캐시에서 밀려난 경우(최근 20개 밖, NFR1.40)의 C16 첫 응답은 다시 읽는 비용이라 30ms와 100ms를 지킬 수 없는데 이 경우에 대한 말이 없다. | 끝-끝 시험마다 로컬·CI 값을 모두 적고, 재는 시작·끝 지점(예: `performance.now()`로 클릭부터 자식 줄이 문서에 생길 때까지)을 적는다. 100ms가 첫째 층에만 적용되는지 둘째 층 이하도 포함하는지 정하고, 밀려난 사슬의 C16 요청은 다시 읽는 경로임을 적어 별도 한도(예: NFR1.31 수준)를 두거나 해당 없음으로 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > 시험 데이터, NFR1.36 | 시험 데이터 모양의 근거가 적혀 있지 않다("지어낸 값"만 있음). 큰 인텐트 모양(요구사항 100개 가까운 규모, coverage 줄 약 1,900, 판정 표 약 300행)은 지난 인텐트 `261029-org-aidlc-dashboard`의 실제 기록과 맞는다(단계 기록 파일 44개, coverage 항목 약 1,962개, 판정 표 약 288줄). 그러나 문서는 이 출처를 대지 않고, 작은 인텐트(파일 10개, coverage 200줄, 표 50줄)는 근거가 전혀 없다. NFR1.36의 1MB 시험은 "요구사항 100개"만 정하고 요구사항당 자식 수와 글자 길이를 정하지 않아, 상한(자식 200개·줄 글자 최대 약 1.5KB로 최악 수십 MB)을 규칙대로 지켜도 1MB를 넘을 수 있는지, 또 넘으면 어떻게 하는지(응답 크기 제한 규칙이 없다)를 시험이 확인하지 못한다. | 시험 데이터 모양의 출처(지난 인텐트 실측값)를 적고 작은 인텐트 모양의 근거나 가정 표시를 더한다. NFR1.36 시험 데이터에 요구사항당 자식 수와 글자 길이 분포를 적고, 최악 모양에서의 응답 크기 어림을 더하며, 1MB 상한을 구조(자식 수 제한 등)로 지키는지 시험으로만 보는지 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > NFR1.35; scalability-requirements.md > NFR1.40 | 메모리 목표 60MB는 목록 요약만 센다. 상세 사슬 캐시 20개는 개수로만 제한되어(바이트 상한 없음) 인텐트 하나 읽기 최대 16MB(NFR2.32)가 해석된 객체가 되면 최악에 매우 커질 수 있고, 어느 메모리 목표에도 들어 있지 않다. 또 `heapUsed` 차이는 가비지 수집 시점에 흔들리고, 목록을 만드는 동안의 최대 사용량(읽은 JSON 중간 값)은 재지 않는다. | 사슬 캐시의 메모리 어림(큰 인텐트 20개)을 적거나 바이트 기준 상한을 더한다. 메모리 시험은 가비지 수집을 강제한 뒤 재는지, 최대 사용량도 보는지 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > NFR10.31; tech-stack-decisions.md > NFR10.33 | 진입 묶음 여유가 U9 몫 8KB를 쓰면 약 5.4KB만 남는다(13,392B - 8,192B). 뒤 단위(`vitest.config.ts`의 `PATH_TARGETS` 소유자 목록에 u13이 이미 있고 계약 요약에 C29(U14)가 있음)가 진입 묶음에 더할 몫이 합쳐져 있지 않아, 한도를 올릴 때 다시 정해야 할 수 있다. 또 NFR10.31은 "등록(자리·라우트·메뉴)만", NFR10.33은 "작은 요약 줄"도 진입에 들어간다고 해 두 문장이 어긋난다. | 남은 단위들의 진입 몫 계획을 한 줄 적거나 U9 몫을 줄일 수 있는지 본다. 요약 줄이 진입 묶음인지 지연 불러오기인지 하나로 정리한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-requirements/performance-requirements.md > NFR1.31~NFR1.40 (번호) | 세부 번호는 모두 x.31~x.40 안이다(확인함). 다만 NFR1은 x.31~x.40 열 개를 전부 써서 코드 생성 중에 NFR1 항목이 하나라도 늘면 다음 단위의 x.41과 겹치지 않으려면 번호 규칙을 다시 정해야 한다. | 번호가 부족할 때의 규칙(예: 같은 번호에 문장을 합치거나 소수 이하 번호 사용)을 한 줄 적거나 NFR1.38~1.40을 합칠 수 있는지 본다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 단계에 지정된 검증 도구 | 지정된 도구 없음, 실행하지 않음 | 수동으로 확인했다. |
| traceability.json ID 확인(수동) | PASS | upstream_ids NFR1~NFR11이 coverage에 모두 있고, target의 세부 ID(NFR1.31~1.40, NFR2.31~2.37, NFR3.31~32, NFR4.31, NFR5.31, NFR6.31~38, NFR7.31~32, NFR8.31, NFR9.31~32, NFR10.31~33, NFR11.31~32)가 나머지 문서에 모두 정의되어 있다. |
| 세부 번호 규칙(수동) | PASS | 모든 세부 번호가 x.31~x.40 안이다. NFR1은 열 개를 모두 썼다(Minor). |
| 상위 NFR 대응(수동) | PASS | 추적 탭 1초·펼치기 100ms·목록 2초/300ms/3초·메모리 60MB·시작 3초(requirements.md 3절 NFR1), NFR2 한도(1MB, 2MB, 200개)가 그대로 옮겨졌다. NFR10 8KB는 U12 코드 요약(여유 13,392B)과 `scripts/check-bundle.mjs`(`ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = 709,610)와 맞는다. |
| 기능 설계와 대조(수동) | PASS(2건 예외) | BR90.1~90.4, BR92.1~92.3, 409 재시도, 오류 격리와 맞는다. 읽기 제한 단위(Major)와 목록 첫 요청 방식(Major)이 기능 설계·계약 요약의 열린 질문을 목표만 정하고 닫지 못했다. |
| U12 리뷰와 같은 실수 확인(수동) | 부분 통과 | 첫 요청 경로: 추적 탭과 목록 모두 "첫 요청"으로 재도록 적혀 있다(개선됨). 재는 범위: 끝-끝 CI 값과 C16 밀려난 경우가 모호함(Minor). 시험 데이터 모양: 근거 미기재(Minor). 동기 계산이 다른 요청을 늦추는 점은 아직 없음(Major의 일부). |

### Summary

수치 목표(추적 탭 1초, 펼치기 100ms, 목록 2초/300ms, 메모리 60MB, 응답 1MB)와 세부 번호, 상위 NFR 대응은 대체로 짜임새 있고 U12 리뷰의 첫 요청 지적도 반영됐다. 다만 목록 캐시 없음 2초는 어림이나 측정 근거 없이 읽기 방식과 동시 수를 NFR 설계로 미루고 있고, 읽기 제한이 출처 단위인지 인텐트 단위인지 모호해 NFR6.32와 NFR1.39가 어긋난다(Major 2건). Major가 둘이라 판정은 READY이지만, NFR 설계에 들어가기 전에 이 두 가지를 먼저 정하기를 권한다.
