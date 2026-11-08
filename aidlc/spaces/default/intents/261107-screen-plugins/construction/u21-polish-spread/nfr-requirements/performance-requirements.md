# 성능 요구사항 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/`(BR131~BR133), `nfr-requirements-questions.md`(질문 없음), `inception/requirements-analysis/requirements.md`(NFR1 지난 목표·시연 규모, NFR10 묶음 한도), 지난 U8 규모 시험(`tests/u8-reports-analytics/server/scale.test.ts` — 2,000 인텐트에서 분석 종류마다 cold 1초·warm 100ms, 선형 증가 2.5배), 실측 진입 묶음 702,963B.
>
> 번호는 `.21x`.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.211 | 지난 목표 유지: 2,000 인텐트에서 **분석 종류마다 cold 1초·warm 100ms**(한도·CI 배수 불변). `plugin-spread`가 `ANALYTICS_KINDS`에 들어가면 기존 규모 시험 루프가 한 종류 더 돌지만 **저절로 통과하지는 않는다**(검토 M-1): 그 시험은 `tests/u8-reports-analytics/fixtures/u8-setup.ts`의 가짜 Governance 문을 쓰고 그 가짜에는 `view()`만 있어, `aidlcAdoption`을 더하지 않으면 루프가 던진다. **요구**: `GovernanceDoor`와 그 가짜에 `aidlcAdoption`을 더하고, `syntheticWorld()`가 2,000 프로젝트 × 플러그인 50개의 **결정적 요약 데이터**를 즉시 반환하도록 확장한다(가짜는 계산하지 않고 미리 만든 값을 돌려준다) | 기존 `scale.test.ts` 그대로 통과(한도 불변) + 새 종류의 cold·warm 수치를 코드 요약에 기록 |
| NFR1.212 | 확산 계산은 조직 × 플러그인 **한 번씩 도는 O(프로젝트 수 + 조직 수 × 플러그인 수)**다. 판정은 하지 않고 U16의 C34 값만 접는다(새 파일 읽기 0, 새 판정 0) | **순수 함수 시험**: 2,000 프로젝트 × 플러그인 50개 분량의 `AidlcAdoptionSummary`를 직접 만들어 접기만 재고 NFR1.211 한도 안임을 확인한다(가짜 문도 U6도 끼우지 않는다 — 검토 M-1) |
| NFR1.213 | 응답 캐시: 기존 분석 캐시(키 `snapshotId|kind|from|to|today`)를 그대로 쓴다 — 같은 스냅샷 두 번째 요청은 문을 부르기 전에 끝난다. `aidlcAdoption`은 U16의 지연 메모를 읽으므로 **메모는 스냅샷당 한 번만** 만들어진다 | **교차 순서 시험**(검토 M-1): 실제 U6를 연결한 앱에서 (가) `/plugins?kind=aidlc` 먼저 → 확산 요청, (나) 확산 요청 먼저 → `/plugins?kind=aidlc` 두 순서 모두에서 `aidlcBuilds`가 **1**임을 확인한다(분석 캐시만으로 자명하게 참이 되는 "같은 요청 두 번"은 쓰지 않는다) |
| NFR1.214 | 선형 증가 2.5배 이내(NFR1.68) 유지 — 새 종류가 그 시험의 측정 대상(bottleneck·quality)을 바꾸지 않는다 | 기존 시험 그대로 |
| NFR10.211 | 진입 묶음 한도 709,610B 그대로(U21 시작 재실측 **702,963B**, 여유 6,647B). 다섯째 탭 본문은 **지연 묶음**에 둔다. **선례 교정(검토 M-2)**: 보고 화면의 네 탭은 `ReportsPage.tsx`에서 **정적 import**라 진입에 있고, 지연되는 것은 차트·내보내기뿐이다. 탭 본문을 폴더 단위로 지연시킨 실제 선례는 **U16의 `governance-plugins`**(`import()` 경계 + `vite.config.ts` 모듈 판정 + `check-bundle.mjs` 청크 등록)이므로 그 방식을 따른다. 설계에서 (a) `import()` 경계 위치, (b) **새 청크로 둘지 기존 청크에 합칠지**, (c) `check-bundle.mjs`가 그 청크를 어떻게 검사할지(진입에서 정적 도달 불가·크기 한도)를 못 박는다. 진입 순증가 **목표 +1,000B 이하**(강제 기준은 한도 709,610B — 올리지 않음) | `npm run verify`의 묶음 검사 + 전후 실측을 코드 요약에 기록 |
| NFR1.215 | 사이드바 초기값 폭 판정은 마운트 때 `matchMedia` **1회**다(resize 리스너 없음) — 다시 그리기·레이아웃 비용이 늘지 않는다 | 웹 시험(`matchMedia` 스파이: 호출 1회, `addEventListener`·`addListener` 0회) |
| NFR1.218 | **첫 확산 요청의 실제 비용**(U16 지연 메모 첫 계산 + 접기)을 실제 U6를 연결한 경로(`u8-setup.ts`의 실제 U6 연결)에서 2,000 프로젝트 × 플러그인 50개로 잰다. 한도는 **새로 만들지 않고 U16이 이미 지키는 값**을 쓴다: cold **1,000ms**·warm **300ms**·응답 **4MB 이하**(`tests/u16-plugin-adoption/server/perf/adoption.test.ts`와 같은 값, CI ×2). 넘으면 한도를 올리지 않고 team.md 안정화 규칙으로 고치거나 요청자와 재협의한다(검토 M-1) | server perf 시험(U16 perf와 같은 한도·같은 측정 방식) |

## Assumptions & Open Questions

- 없음.
