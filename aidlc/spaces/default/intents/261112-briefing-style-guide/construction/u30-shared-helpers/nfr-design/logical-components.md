# 논리 구성 요소 — U30 u30-shared-helpers

> 입력: `construction/u30-shared-helpers/nfr-requirements/tech-stack-decisions.md`(NFR1.301, NFR5.301·5.302, NFR6.301, NFR8.301, NFR9.301, NFR11.301)와 그 검토 `reviews/review-01.md`(R-01·R-03), `construction/u30-shared-helpers/nfr-requirements/security-requirements.md`, `construction/u30-shared-helpers/functional-design/functional-spec.md`와 그 검토, `inception/contract-design/contract-summary.md`(C58), 지금 코드와 직전 빌드(`6efaec8`의 `dist/web/.vite/manifest.json`, `dist/web/assets/index-*.js`), `scripts/check-bundle.mjs`, `vitest.config.ts`.
>
> 종류가 library라 배포 단위나 기반 시설은 없다. 이 문서는 헬퍼 셋이 코드와 묶음 안에서 어디에 놓이는지 정한다. 또 실패가 어디까지 번지는지, 성능·신뢰성 요구를 어떻게 지키는지도 함께 정한다.

## 1. 구성 요소

| ID | 구성 요소 | 위치(제안, 이름은 코드 생성이 확정) | 쓰는 곳 | 묶음 위치 |
|---|---|---|---|---|
| LC1 | `withStableSnapshot`, `RETRY` | `src/server/snapshot/stable.ts`. 가져오기 없는 순수 파일이고, `snapshot/index.ts`에서 다시 내보낸다 | 서버 9개 파일, 19곳 | 서버만(웹 묶음에 없음) |
| LC2 | `useResource` + share 표 | `src/web/app-shell/use-resource.ts` | U4 `slots/use-load.ts`, U6 `slots/use-load.ts`(진입), U5 `charts/use-chart-request.ts`(cost-charts 청크), U8 `chart-request.ts`(report-charts 청크, `heatmap/ActivityHeatmap.tsx`도 씀) | 진입. 진입이 정적으로 가져오므로, 두 지연 청크는 진입에 있는 것을 가져다 쓴다 |
| LC3 | `LazyPlace` | `src/web/app-shell/LazyPlace.tsx` | U5 `LazyCostCharts.tsx`, U8 `ReportChartsSlot.tsx`(둘 다 진입) | 진입 |

- 루프 수는 **9개 파일 19곳**이다. `for (let attempt` 수를 파일마다 세어 확인했다: u3 캐시 3, u4 1, u5 1, u6 3, u7 1, u8 보고 2, u8 히어로 5, u9 2, u10 1. 기능 명세 1절의 "10개 파일 20곳"은 u8 두 파일을 따로 센 잘못이다(FD 검토). 코드 계획과 코드 요약에는 19곳으로 적는다.
- **지연 청크 경로는 얇은 자리 파일에 남긴다.** `import('./charts/CostCharts.tsx')`와 `import('./ReportCharts.tsx')`는 지금 파일에 그대로 두고, LazyPlace에는 `load` 함수로 넘긴다. 그래야 vite 청크 이름(cost-charts·report-charts)과 check-bundle (d)의 "청크마다 하나, dynamicImports로만" 조건이 그대로다.
- 이름이 같은 내보내기(`useSlotLoad`, `useGovernanceLoad`, `useChartRequest`, `sharedRequest`)는 얇게 남길지 코드 생성이 정한다. 남기면 부르는 쪽 파일을 고치지 않아도 된다. 남길 때는 한 줄짜리 위임만 둔다.
- C58의 문구(gather → compute, `state`·`data`·`onError`)와 이 단위의 시그니처는 다르다. 인셉션 계약은 고치지 않는다. U32 이후 단위의 FD가 U30 기능 명세 2·3절을 따른다(FD 검토). 코드 요약에도 이 차이를 적는다.

```mermaid
flowchart LR
  subgraph server["서버"]
    LC1["LC1 withStableSnapshot"]
    S9["u3 u4 u5 u6 u7 u8 u8-value u9 u10 (19곳)"]
    S9 --> LC1
  end
  subgraph entry["진입 묶음"]
    LC2["LC2 useResource"]
    LC3["LC3 LazyPlace"]
    U4["U4 use-load (share)"] --> LC2
    U6["U6 use-load"] --> LC2
    LCC["U5 LazyCostCharts"] --> LC3
    RCS["U8 ReportChartsSlot"] --> LC3
  end
  subgraph lazy["지연 청크"]
    CC["cost-charts: U5 use-chart-request"]
    RC["report-charts: U8 chart-request, heatmap"]
  end
  CC --> LC2
  RC --> LC2
  LCC -.->|"import()"| CC
  RCS -.->|"import()"| RC
```

<!-- Text fallback: 서버의 9개 파일 19곳이 LC1 withStableSnapshot을 쓴다. 진입 묶음 안에서 U4·U6 use-load가 LC2 useResource를, U5 LazyCostCharts와 U8 ReportChartsSlot이 LC3 LazyPlace를 쓴다. 지연 청크 cost-charts(U5 차트 요청)와 report-charts(U8 차트 요청, 히트맵)도 진입의 LC2를 쓴다. 두 자리 파일은 자기 청크를 import()로 불러온다. -->

## 2. 실패 영역과 번지는 범위

| 구성 요소 | 잘못되면 | 번지는 범위 | 막는 방법 |
|---|---|---|---|
| LC1 | 모든 읽기 문의 응답 | 높음. 서버 문 19곳에 걸친다 | 시도 몸통은 자리에 그대로 둔다(BR301.2). 헬퍼는 10줄 안팎이고 `catch`가 없다. 헬퍼 시험(S7·S8·S10·S11, NFR6.301)을 먼저 녹색으로 만든 뒤 옮긴다. 옮기는 순서는 V1 자리, V2(u4), V3(u3·u6 거울), V4(u9), V5(u7)다. 파일 하나를 옮길 때마다 그 파일의 기존 시험을 돌린다 |
| LC2 | 숫자 자리·차트 자리의 값 | 중간. 네 단위의 자리(U4·U6 숫자 자리, U5·U8 차트)에 걸친다 | 실패는 자리 안에 남는다("불러오지 못함"). 셸 알림으로 가지 않는다. 상태 전이 표(기능 명세 3절)를 시험 표로 그대로 옮긴다 |
| LC3 | 비용 차트·보고 차트 자리 | 낮음. 두 자리 | 경계가 자리마다 따로다. 한 자리가 실패해도 아래 표와 다른 자리는 그대로 보인다 |

- 공유 자원은 LC2의 share 표(모듈 Map 하나, 최대 200)뿐이다. `share: true`인 U4 자리만 쓴다.
- U7 `featured`의 시작 시각과 로그 호출은 지금 루프 밖에 있다. 헬퍼 호출 밖에 그대로 둔다(FD 검토).
- U9 V4(중지 오류면 다시)는 시도 몸통이 중지 오류를 잡아 RETRY를 돌려주고, 다른 오류는 그대로 던진다. 헬퍼에는 오류 종류 판정이 없다.

## 3. 성능 (NFR1.301)

- 헬퍼는 시도마다 `await attempt()` 하나를 기다린다. 이것은 지금 루프 몸통이 하던 await와 같다. 타이머, 지연, 백오프는 없다. 지금 루프도 바로 다시 시도한다. 이 재시도는 같은 프로세스 안에서 스냅샷이 바뀌는 경쟁을 푸는 것이라, 네트워크 일시 오류처럼 기다릴 이유가 없다.
- 시도 수는 기본 5다(BR301.4). 자리마다 지금 쓰는 값만 쓴다.
- 확인: perf 프로젝트 6파일과 기존 시간 시험이 시간 한도를 바꾸지 않고 통과한다.

## 4. 진입 묶음 (NFR8.301, 검토 R-03)

**추정(직전 빌드 `6efaec8`에서 잼):** 진입 JS 한 파일을 gzip level 9로 다시 잰 값이다(로컬 Node 26).

| 변화 | gzip 차이 |
|---|---|
| U8 지연 자리 쌍둥이(경계 클래스 + 자리 함수, 압축 전 816B)를 지움 | −109B |
| 진입의 U4·U6 자리 훅(각 압축 전 약 340B)을 지우고, 중지·다시 불러오기·로그·share를 모두 담은 훅 하나로 바꿈(지금 U5 차트 훅을 바탕으로 흉내 냄) | 약 +42B |
| 합계 | **약 −67B** |

이 흉내는 실제 코드가 아니라서 ±150B 정도 틀릴 수 있다. CI 여유가 778B라 한도 안일 것으로 본다.

**코드 요약에 꼭 적을 것:** 진입 바이트 전/후(로컬 Node 26과 Node 22 둘 다), 한도 709,610B까지의 여유, cost-charts·report-charts 청크 바이트 전/후.

**한도를 넘으면 이 순서로 대응한다:**
1. Node 22로 잰 진입이 709,610B를 넘거나, 여유가 1,000B보다 작으면 원인부터 본다. 먼저 manifest에서 진입 정적 도달에 새 모듈이 들어왔는지 확인한다. 예를 들어 `load`의 `import()`가 LazyPlace로 옮겨 가서 청크 모듈이 진입으로 끌려온 경우다. 그런 경우면 경로를 얇은 자리 파일로 되돌린다.
2. 원인이 그것이 아니고 헬퍼 자체가 크면, share 표 코드(`Map`, 지우기, 200개 상한)를 `share` 옵션 갈래에서 U4 자리 파일 쪽 load 감싸기로 옮겨 진입 훅을 줄인다. 동작은 같아야 한다(S9). 이 갈래도 진입에 남으므로 줄어드는 양만큼만 효과가 있다.
3. 그래도 넘으면 한도를 올리지 않는다. 잰 숫자를 가지고 요청자에게 묻는다. 고를 것은 둘이다. 진입의 다른 부분을 지연 청크로 빼는 쪽(직전 `92eb913` 선례)과 해당 비기능 요구를 고치는 쪽이다.

## 5. 시험과 커버리지 (NFR6.301, NFR9.301, NFR5.301·5.302, NFR11.301)

| 항목 | 설계 |
|---|---|
| 헬퍼 단위 시험 | 서버: 보안 설계 S7·S8·S10·S11과 "세 번째에 값 → 값", maxAttempts 1 미만이면 곧바로 RangeError(기능 명세 8절). 화면: 상태 전이 표의 일곱 줄마다 한 시험 이상과 S1~S5·S9, reload, key null(요청 0번) |
| PATH_TARGETS | 새 헬퍼 세 파일을 95%로 더한다(48곳 → 51곳). 이 단위의 시험만으로 덮는다(소유 단위 규칙) |
| 옮긴 곳의 기존 시험 | 단언 수를 줄이지 않는다. 서버 9개 파일과 화면 6개 파일(U4·U6 use-load, U5·U8 차트 요청, 두 자리 파일)의 기존 시험 단언 수를 파일마다 전/후로 코드 요약 표에 적는다 |
| 바뀌는 기대값 | U4 share 표 키 끝에 `#0`(reload 순번)이 붙는다. U6 자리는 key가 바뀌면 이전 요청을 중지한다(지금은 무시만 함). 그래서 U4·U6에 ApiAbortedError 처리가 새로 생긴다. 시험 기대값만 고치고 이유를 코드 요약에 적는다 |
| 쌍둥이 흔적 | `TWIN FILE` 문자열이 `src`에 0건(지금 4곳) |

## 6. 이번에 옮기지 않는 같은 모양

같은 모양(`key#dataVersion` 요청 키, 자리 안 실패)의 훅이 FR8.1 목록 밖에도 있다. 이번에는 옮기지 않는다. 인텐트가 끝날 때 deferred-backlog 후보로 적는다.

- U5 `slots/CostSlots.tsx` 안의 자리 훅. 진입에 있고 U4·U6 훅과 거의 같은 모양이다.
- U3 `use-request.ts`, U8 `use-report-request.ts`, U9 `api.ts`. 실패를 셸 알림으로 보낸다(기능 명세 1절).
- U1 `panel-request.ts`, `use-explorer-data.ts`, U5 `slots/intent-cost-loader.ts`, U10 `use-value-insights.ts`. 저장·묶음 방식이 다르다.

코드 계획 승인 때 요청자가 CostSlots 하나를 더하라고 하면, 같은 시험 규칙(단언 수 유지)으로 함께 옮길 수 있다.
