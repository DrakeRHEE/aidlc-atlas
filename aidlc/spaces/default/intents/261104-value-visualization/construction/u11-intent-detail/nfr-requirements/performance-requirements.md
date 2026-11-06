# 성능 요구사항 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/functional-design/{rules.md BR86.7·BR86.1·BR86.2, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1: 화면 이동 1초, 그래프 점 2,000개에서 확대·이동 다시 그리기 100ms), `inception/contract-design/contract-summary.md`(이 단위는 새 API 없음 — 지난 C5 네 요청 그대로), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md`(NFR10.3 단위별 진입 묶음 몫: U11 8KB).
>
> 이 단위의 세부 NFR 번호는 U10(x.1~x.9)과 겹치지 않게 x.11부터 쓴다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.11 | 순수 계산: 점 2,000개(레인 8개, 단계 15개, 고정 시드)에서 범위 하나에 대한 `layoutGraph` + `clusterLane` + 연결선 계산이 로컬 30ms, CI 60ms 이하(BR86.7가). 워밍업 2회 뒤 7회 재서 중앙값으로 판정 | node 성능 시험 |
| NFR1.12 | 다시 그리기: 점 2,000개 시험 인텐트에서 [확대]를 누른 순간부터 그래프 머리 "표시:" 뒤 범위 글자가 누르기 전과 달라지는 순간까지 100ms 이하(CI 200ms)(BR86.7나). 준비: 지금 `decisions.spec.ts`처럼 임시 작업 폴더에 `buildWorkspace`·`auditFile`로 인텐트 하나(사람 8명, 결정 2,000개, 단계 15개, 고정 시드)를 만들어 `POST /api/v1/sources`로 등록하고 실제 모드를 기다린 뒤 열고, 끝에 샘플 모드·출처를 되돌린다(저장소에는 생성 함수만, 기록 파일은 커밋하지 않음). 사전 단언: `/events` 응답이 2,000개이고 그래프에 표시가 그려짐. 측정은 페이지 안에서 — 클릭 핸들러 직전 `performance.now()`, MutationObserver가 범위 글자 변화를 본 순간 `performance.now()`. 워밍업 1회 뒤 5회 중앙값 | Playwright 시험 |
| NFR1.13 | 탭 바꾸기: 탭을 누른 뒤 그 탭의 첫 내용(간트 루트·그래프·산출물 영역)이 보일 때까지 1초 이하(지난 "화면 이동 1초") | 끝-끝 시험(지난 1초 안 다섯 영역 시험을 탭별로) |
| NFR1.14 | 간트 줄 만들기: 단계 실행 500개(단위 20개 × Construction 단계 5개 × 재실행 평균 5회, 고정 시드)에서 줄·막대 계산 로컬 20ms, CI 40ms 이하. 워밍업 2회 뒤 7회 중앙값 | node 성능 시험 |
| NFR1.15 | 요청 수: C5 네 요청(intent, stages, events, outputs)은 상세를 열 때 각각 1회만 가고, 탭을 바꿔도 다시 가지 않는다. 자리 부품(version·traceSummary·cost·trace·documents)이 내는 요청은 세지 않는다 — 자리는 탭을 다시 열면 다시 그려져 자기 요청을 다시 낼 수 있다(허용, 지난 자리 규칙과 같음) | 화면 시험(이 네 경로의 대역 호출 수만 셈) |
| NFR10.11 | 진입 묶음: U11 몫 8KB(gzip) 안내. 합계는 U10의 `ENTRY_GZIP_LIMIT`가 강제 | `npm run verify` 묶음 검사, 코드 요약에 증가분 |
