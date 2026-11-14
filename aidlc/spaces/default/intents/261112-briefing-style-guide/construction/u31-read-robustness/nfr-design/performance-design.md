# 성능·묶음 설계 — U31 u31-read-robustness

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.311~1.317, NFR8.311~8.313), `scalability-requirements.md`(NFR1.318~1.321), `functional-design/functional-spec.md`(4.0~4.4절), 지금 코드(`record-reader/index.ts:328-400`, `limit.ts`, `cursor.ts`, `reread/manager.ts`, `scripts/check-bundle.mjs:290-306`, `vitest.config.ts` perf 프로젝트), 이 단계의 실측(아래 1절).

## 1. 실측 (이 저장소, 2026-11-14, Node 26, 로컬)

빌드한 읽기 코드(`dist/server/record-reader`)로 이 저장소를 실제 출처 하나로 읽고 쟀다. 재는 데 쓴 임시 스크립트는 git이 무시하는 `coverage/` 아래에 두었고 커밋하지 않는다.

| 값 | 실측 |
|---|---|
| 이 저장소 읽기(처음부터) | 174ms, ok |
| 감사 파일 다섯의 원본 크기 | 5,271,608B |
| 읽기 상태(커서 + 해석한 항목 + Git 캐시) JSON | 2,602,911B |
| 읽은 결과(WorkspaceResult) JSON | 2,874,397B |
| 캐시 대 원본 비 | 1.04배 |
| 위 둘을 되풀이한 64 MiB JSON의 `JSON.parse` | 중앙값 97ms(5회) |
| 같은 것의 `JSON.stringify` | 중앙값 60ms(5회) |

- 캐시 크기는 이 저장소에서 원본 감사 파일과 거의 같다(1.04배). 이 값은 이 저장소 하나에서 잰 것이라, 항목 밀도가 다른 출처에서는 달라질 수 있다. 64 MiB 상한(NFR1.320)이면 이 비율에서 감사 파일 합 약 60 MB인 출처까지 캐시가 된다.
- 검토자가 같은 Node 26에서 다른 64 MiB 문서로 잰 값은 맨 `JSON.parse` 210~250ms, 키 이름을 보는 reviver를 붙이면 1,100~1,800ms였다(검토 Major). 그래서 reviver를 쓰지 않는다(security-design.md SC-4). 검증기는 해석 뒤 알려진 필드만 복사한다.
- 맨 해석 97~250ms에 복사 검증(해석 시간의 2~3배로 어림)을 더하면 약 0.3~1.0초다. 1초 한도(NFR1.316)에 가깝다. 코드 생성 때 perf 시험으로 최종 방식(해석 + 검증 + 새 객체)을 잰다(5절). 넘으면 한도를 올리지 않는다. 캐시 상한을 32 MiB로 낮추는 쪽으로 간다(상한을 넘는 출처는 캐시 없이 동작, NFR1.320). 이 값은 코드 요약에 적는다.

## 2. 끝까지 읽기와 진척 시계 (NFR1.312·1.313, BR312)

- **읽기 손잡이**: `readSources`는 출처마다 손잡이를 돌려준다. 손잡이에는 약속, 진행, 중단 함수가 있다. 관리자는 `Promise.race`로 "제때 시점 타이머"와 "모든 손잡이 끝남"을 기다린다.
- **진척 시계**: 출처마다 `ProgressClock` 하나(순수, 주입한 `now`·타이머)다. 시작 시각을 첫 진척으로 센다. `limitFs`가 작업 하나를 놓을 때 `tick()`을 부른다. 시계는 질의 `isStalled(at)`(마지막 진척 + 10초 ≤ at)을 갖고, 정지를 알리는 타이머도 둔다(제때 시점 전에 멈춘 출처를 끝내려고). 정지가 정해지면 그 뒤 `tick()`은 아무것도 하지 않는다(늦은 작업 무시).
- **같은 틱**: 순서를 타이머 생성 순서에 맡기지 않는다(검토 Major — `tick()`마다 마감을 다시 걸어 정지 타이머가 나중에 만들어질 수 있음). 제때 시점 처리는 한 번의 동기 단계다. 먼저 아직 끝나지 않은 모든 손잡이에 `isStalled(지금)`을 물어 참이면 failed(timeout)로 끝내고, 그 뒤 남은 손잡이를 이어 읽기로 넘긴다. 그래서 시작부터 멈춘 출처는 제때 시점에 언제나 failed다. 가짜 시계 시험은 정지 마감과 제때 시점이 같은 시각인 경우를 이 질의로 판정한다.
- **진행 값**: 손잡이의 진행은 파일을 찾을 때(stat) `filesSeen`·`bytesSeen`을, 파일·조각을 끝낼 때 `filesDone`·`bytesDone`을 올린다. `GET /status`는 진행 중인 손잡이와 이어 읽기의 진행을 그때 읽어 싣는다(복사).

## 3. 감사 파일 조각 읽기 (NFR1.314, BR313)

- 조각 크기 4 MiB, 줄 상한 4 MiB. 조각 하나는 미리 잡은 4 MiB 버퍼에 1 MiB씩 네 번 읽어 채운다(`ReadHandle.read(위치, 1 MiB)`). 1 MiB 읽기 하나가 끝날 때마다 진척이다. 그래서 진척 시계가 거짓으로 정지를 판정하는 것은 저장소가 1 MiB를 10초 안에 못 읽을 때(약 100 KB/s 미만)뿐이다. 그 위험은 코드 요약에 적는다(검토 Minor).
- 한 번의 할당 가운데 가장 큰 것은 경계에 걸친 줄을 이어 붙일 때의 8 MiB(남은 줄 ≤ 4 MiB + 그 줄의 나머지 ≤ 4 MiB)다. 조각 전체를 이어 붙이지 않고 줄 하나만 이어 붙인다. 이것이 NFR1.314의 판정 대상(가장 큰 할당 ≤ 8 MiB)이다.
- 파일 하나를 읽는 동안의 최대 순간 메모리 어림은 이렇다(검토 Minor). 조각 버퍼 4 MiB에 남은 줄 4 MiB, 이어 붙인 줄 8 MiB를 더하고, 줄 하나를 글자로 바꿀 때 최대 바이트의 2배(UTF-16)인 16 MiB를 더해 약 32 MiB다. 출처마다 파일 작업은 동시 2개라 출처 하나가 약 64 MiB, 출처가 n개면 그 n배다. 보통 기록(줄 수 KB)에서는 조각 버퍼 4 MiB × 2 안팎이다.
- 줄 나누기는 순수 함수(`audit-chunks.ts`)다. 입력은 (남은 바이트, 새 조각, 상태)이고 출력은 (끝난 줄들, 남은 바이트, 새 상태, broken-line 수)다. 조각 하나에 줄바꿈이 없고 남은 바이트가 4 MiB를 넘으면 broken-line 하나로 세고 다음 줄바꿈까지 버린다.
- 끝 16 KiB 검증은 `read(readOffset − 16 KiB, 16 KiB)` 하나다.

## 4. 진입 묶음 (NFR8.311~8.313)

| 들어가는 것 | 어디 | 어림(gzip) |
|---|---|---|
| 실패 알림 줄의 시각 덧붙임 | 진입(`ShellLayout`) | 약 80B |
| 읽는 중 알림(Flashbar 항목, 출처마다 `ProgressBar`, 시각) | 진입(`ShellLayout`) | 약 350~450B |
| 새 문구 6쌍(알림 쪽) | 진입(app-shell 문구) | 약 200~250B |
| `SourceStatus` reading 표시(설정 화면의 상태 글자) | 진입(u2 `SettingsPage`) | 약 40B |
| 큰 파일 목록·두 단추·문구 7쌍·두 POST 부르기 | 새 지연 청크 `read-settings` | 약 1.5~2.2KB(한도 4,096B) |
| 특이점 줄의 오래됨 배지 | 지연 청크 `anomalies` | 약 80B |
| 합(진입) | | 약 +670~820B, 목표 +800B |

- 측정은 세 지점이다(판정 Node 22). (1) 고치기 전, (2) 진입 쪽(알림·문구)만 넣은 뒤, (3) 다 넣은 뒤.
- 구간 규칙(NFR8.312): +800B 이하면 진행한다. 넘으면 읽는 중 알림의 내용 부품(출처별 막대 줄)을 지연 청크 `read-settings`로 옮기고, 진입에는 알림 틀과 한 줄 문구만 둔다. 그 뒤 +1,200B 이하면 이유를 적고 진행한다. 넘으면 멈추고 묻는다.
- `read-settings`는 U32 `LazyPlace` 방식으로 설정 화면의 출처 표 아래 자리에서 불러온다. 청크가 오기 전·실패하면 그 자리는 비어 있고(설정 화면의 다른 부분은 그대로), 실패면 "다시 시도" 한 줄이다.
- `vite.config.ts`: U32 `anomalies`처럼 청크 이름 묶음 항목을 하나 더한다(이름 `read-settings`, `test`는 `src/web/u2-ingestion/read-settings/` 아래 모듈, 우선순위는 `anomalies`와 같은 단계로 `$initial` 묶음보다 아래). 이 항목이 없으면 청크가 이름으로 만들어지지 않아 check-bundle이 찾지 못하거나 진입에 섞인다(검토 Minor).
- `scripts/check-bundle.mjs`: `READ_SETTINGS_CHUNK = 'read-settings'`, `READ_SETTINGS_LIMIT_BYTES = 4_096`를 더하고 경로 목록에 넣는다. `.d.mts`와 U13 check-bundle 시험의 목록 기대값을 함께 바꾼다(단언 수 유지).
- 측정 지점 (3) 뒤에 check-bundle의 `read-settings path` 줄(한도 안)과 "not reached statically from index.html"(정적 도달 없음)이 통과하는지 본다.

## 5. 시간 시험의 자리 (NFR1.311·1.315·1.316, NFR9.312)

| 시험 | 시계 | 자리 |
|---|---|---|
| 제때 시점, 진척 시계, 같은 틱, 이어 읽기 순서 | 주입한 가짜 시계 | server 프로젝트(`tests/u31-read-robustness/server/`) |
| 캐시가 있는 시작 → 첫 스냅샷 2초(NFR1.315) | 실제 | perf 새 파일 `tests/u31-read-robustness/server/perf/read-cache.perf.test.ts` |
| 64 MiB 캐시 parse+검증, stringify 각 1초(NFR1.316) | 실제 | 같은 perf 파일 |
| 지금 첫 읽기 10초·다시 읽기 1초 등 | 실제 | 그대로(`tests/u2-ingestion/server/perf.test.ts`) |

- perf 파일은 예열 1회 뒤 5회 재서 중앙값으로 판정한다. 로컬 한도는 2초·1초, CI는 설계 배수 2배(4초·2초)다.
- `vitest.config.ts`: 이 설정은 단위 폴더마다 include를 손으로 늘린다(검토 Minor). 더하는 줄은 다음과 같다.
  - server 프로젝트 include `tests/u31-read-robustness/server/**/*.test.ts`, exclude `tests/u31-read-robustness/server/perf/**`
  - web 프로젝트 include `tests/u31-read-robustness/web/**/*.test.tsx`(순수 웹 시험을 두면 `.test.ts` 줄도)
  - perf 프로젝트 include `tests/u31-read-robustness/server/perf/**`
  - perf 프로젝트는 7 → 8파일이다. `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 기대값이 있으면 바꾼다(단언 수 유지).
  - 코드 계획의 첫 확인으로, 단위 한정 실행이 빈 폴더에서 "no test files"로 끝나는지(include 등록)와 시험을 쓴 뒤 실제로 찾는지를 본다.
- 흔들리면 한도를 올리지 않는다. 팀 관행대로 측정을 안정시킨다(예열, 중앙값, 재는 구간에서 실제 입출력 빼기).

## 6. 캐시 쓰기의 비용 (NFR1.316·1.317)

- 쓰기는 교체 뒤, 출처마다 줄 하나로 차례로 한다. 출처 사이에 `setImmediate` 한 번이다.
- 바뀐 것이 없으면 직렬화도 하지 않는다. 판정은 SourceResult 행이 바뀌었는지(객체 동일성), 그 출처의 커서 하나라도 이번 읽기에서 새로 만들어졌는지(재사용 표시)다.
- 5분 자동 다시 읽기가 바뀐 것 없이 끝나면 디스크 쓰기는 0회다.
