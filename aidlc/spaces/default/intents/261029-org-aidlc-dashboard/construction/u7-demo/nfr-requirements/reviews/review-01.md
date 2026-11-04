## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U7 NFR 요구 문서 3종과 traceability.json은 대체로 구현 가능한 수준이다. 확인한 내용은 다음과 같다.

- **ID 충돌 없음**: NFR1.60~62, NFR2.37~40, NFR4.5, NFR5.9, NFR6.57~62, NFR7.16~17, NFR8.7, NFR9.14, NFR10.9, NFR11.9가 U1~U6의 마지막 번호 바로 다음이고, 각각 정확히 한 번씩만 나온다.
- **기술 선택은 실현 가능하다**: `@cloudscape-design/components`는 ^3.0.1407이고 `live-region` 컴포넌트가 설치돼 있다. `ShellLayout.tsx`는 `AppLayout`에 `toolsHide`를 쓰므로 `splitPanel` 속성을 더할 수 있다. 새 의존이 없다.
- **NFR3 N/A 사유는 타당하다**: U7은 서버에 저장하지 않고 역할을 localStorage에만 둔다.
- **신뢰성·접근성·관측·유지보수 행을 성능 문서에 둔 것은 허용한다**: `ui` 단위는 문서 3종만 만들고, 머리글과 traceability가 위치를 밝혔다. 다만 아래 Minor 3번(U6와의 형식 차이)을 참고한다.

그러나 보안 요구 NFR4.5의 확인 방법이 실제 시험 범위와 맞지 않아 Major 1건이 있다. 이것만으로는 차단하지 않는다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/security-requirements.md > NFR4.5 | NFR4.5는 "U1 demo-data 시험과 U6 demo-values 시험이 그대로 덮는다"고 하지만 실제로는 덮지 않는다. `tests/u1-walking-skeleton/server/demo-data.test.ts`의 `DEMO_ROOT`는 `demo/workspaces`뿐이라 `demo/demo-guide.json`과 `demo/people-mapping.json`은 이메일·URL 검사 대상이 아니다. U6 demo-values 시험은 catalog/settings/documents 세 파일만 본다. 따라서 새로 만드는 `demo-guide.json`과 매핑표 줄은 실제 사내 값이 들어가도 막는 시험이 없다. billing 워크스페이스만 덮인다. | NFR4.5 확인 방법을 "U7이 demo-data 시험의 스캔 범위를 `demo/` 아래 모든 JSON(`demo-guide.json`, `people-mapping.json`, `plugin-catalog.json` 포함)으로 넓힌다"로 바꾼다. 같은 시험에서 `people-mapping.json`의 이름을 허용 목록(지어낸 이름)과 대조하는 요구도 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/security-requirements.md > NFR2.37 | 배너 문구는 "샘플 모드에는 이 앱 저장소의 실제 작업 기록도 함께 보입니다"를 샘플 모드에서 항상 보인다고 한다. 그러나 BR54.3에 따르면 `ATLAS_DEMO_SELF=off`일 때는 이 저장소가 출처에서 빠진다. 그때는 배너가 사실과 다르다. | 배너 표시 조건을 "샘플 모드이고 이 저장소가 출처에 포함된 경우"로 한정한다. `ATLAS_DEMO_SELF=off`일 때 배너가 없고 배지도 붙지 않는 시험을 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/security-requirements.md > 위협 모델 / NFR2.38, NFR2.40 | `demo-guide.json`의 key 값을 입력으로 취급하는 요구가 없다. 서버가 파일의 key를 실제 스냅샷에 있는 인텐트·프로젝트·스페이스로 확인한 뒤에만 돌려준다는 내용이 없다. 확인하지 않으면 `/demo/featured`가 존재하지 않는 key나 임의 문자열을 돌려주고 화면이 그 key로 이동한다. NFR6.58은 깨진 파일만 다룬다. 같은 로그 규칙(mode·basis·시간만)이 NFR2.40과 NFR6.62에 중복돼 있다. | NFR2.40에 "서버는 key를 스냅샷에 실제로 있는 것과 대조하고 형식·길이를 검사해 어긋나면 대상 없음으로 처리한다"를 더한다. 로그 규칙은 한 곳을 기준으로 하고 다른 곳은 참조만 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/performance-requirements.md > NFR1.60, NFR1.62 | 장면 이동 1초 목표 안에 강조 찾기가 최대 3초 기다림이라는 상반된 수치가 함께 있다. "1초 이내 화면 열림"과 "강조 대기 3초"의 측정 시작·끝 지점이 구분돼 있지 않아 끝-끝 시험을 어떻게 판정할지 해석이 갈린다. 강조 대기 중 부하(`MutationObserver`)의 상한과 정리 시점도 없다. | 측정 구간을 분리해 적는다. 예: "화면 라우트 전환 완료까지 1초, 강조는 그 뒤 최대 3초". 3초가 지나거나 장면이 바뀌면 관찰자를 해제한다는 요구를 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/performance-requirements.md > "신뢰성·관측·유지보수" 표 | 이 표는 모든 행이 NFR6~NFR11 번호로 흩어져 있고, 번호도 NFR6.57, NFR6.58, NFR6.59, NFR6.60, NFR6.61, NFR7.16, NFR7.17, NFR8.7, NFR10.9, NFR11.9, NFR9.14, NFR6.62로 섞여 있다. U6는 신뢰성·관측을 별도 파일로 두어 찾기 쉬웠다. `ui` 단위에서 합치는 것은 허용되지만 같은 표에 접근성(NFR7)과 관측(NFR6.62)이 섞여 읽기 어렵다. | 표를 NFR 번호 순서로 정렬하거나 소제목(신뢰성, 접근성, 관측, 유지보수)으로 나눈다. 내용 변경은 필요 없다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-requirements/tech-stack-decisions.md > 시연 패널 / 낭독 알림 | 분할 패널을 `AppLayout`의 `splitPanel`로 정한 근거에 좁은 화면 동작 한 줄뿐이다. `ShellLayout.tsx`는 `toolsHide`와 `navigationOpen` 상태를 쓰므로 `splitPanelOpen`/`splitPanelPreferences`를 앱 틀이 상태로 가져야 하고, 장면 이동 중에도 패널이 닫히지 않아야 한다는 제약이 안 적혀 있다. 또 `LiveRegion`과 NFR7.16의 aria-live 문구 사이 관계도 모호하다. | 결정 표에 "패널 열림 상태는 `ShellLayout`이 소유하고 라우트 전환에도 유지한다"를 한 줄 더한다. 낭독 알림은 `LiveRegion` 하나로 통일한다고 명시한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ID 중복 검사(grep, `construction/u*/nfr-requirements/*.md`) | 새 ID 각 1회, 충돌 없음 | U7이 쓴 번호는 U1~U6 최댓값 다음이다 |
| 코드 확인(`package.json`, `ShellLayout.tsx`, `live-region`) | Cloudscape ^3.0.1407, LiveRegion 있음, AppLayout 사용 | 기술 선택은 실현 가능하다 |
| 코드 확인(`demo-data.test.ts`, `demo-values.test.ts`) | 스캔 범위는 `demo/workspaces` 및 세 파일뿐 | NFR4.5의 "그대로 덮는다"는 사실과 다르다 (Major) |

### 판정 근거

Critical은 없고 Major는 1건(2건 이하)이므로 READY이다. NFR4.5의 확인 방법은 구현 전에 고쳐야 한다. 샘플 파일에 실제 값이 섞이는 것을 막는 시험이 없으면 프로젝트의 Forbidden 규칙(Q10)을 지킬 수 없다.

### Assumptions & Open Questions

None.
