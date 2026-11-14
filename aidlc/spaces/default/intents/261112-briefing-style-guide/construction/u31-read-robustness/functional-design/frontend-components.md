# 화면 부품 — U31 u31-read-robustness

> 입력: `functional-spec.md`(2·4·8절), `rules.md`(BR314.3, BR315.5, BR317.1~317.3), `functional-design-questions.md`(Q4 A, Q5 A, Q6 A, Q8 A, Q9 A), 지금 코드(`src/web/app-shell/ShellLayout.tsx:48-71`, `shell-context.tsx:25-26·212·241`, `src/web/u2-ingestion/SettingsPage.tsx`, `src/web/u11-briefing/*`).
>
> 새 화면은 없다. 바뀌는 곳은 화면 위 알림, 설정 화면의 출처 줄, 특이점 목록 줄이다. Cloudscape 부품과 U37 토큰만 쓰고 새 색·간격 값은 없다. 글자는 모두 React 글자 자식이다.

## 1. 바뀌는 부품

| 부품 | 위치 | 바뀌는 것 | 규칙 |
|---|---|---|---|
| 실패 알림 줄 | app-shell `ShellLayout` `useNotices` | `statusMeta.staleSources`에 cause failed로 있는 출처 줄 끝에 " · 마지막 정상 데이터 {시각} 기준" | BR317.2 |
| 읽는 중 알림(새 항목) | 같은 곳, Flashbar 항목 하나 | `ReadStatus.progress`가 있거나 `staleSources`에 cause reading·cached가 있을 때. 출처마다 Cloudscape `ProgressBar`(값 = bytesDone/bytesSeen %, 라벨 = 출처 id, 보조 글자 = "파일 {filesDone}/{filesSeen}") 한 줄. 화면에 오래된 데이터가 있으면 "지금 보이는 데이터: {시각} 기준" | BR317.2 |
| 오래됨 배지 | web-u11 특이점 목록 줄(지연 청크 `anomalies`) | `anomaly.stale`이면 U38 `TintedBadge`(neutral) "오래됨" + "{staleAsOf 시각} 기준" | BR317.3 |
| 큰 파일 목록 | web-u2 `SettingsPage` 출처 줄 아래 | `Source.largeFiles`가 있으면 "읽지 않은 큰 파일" 목록(상대 경로, 크기)과 줄마다 [이 파일 읽기] | BR314.3 |
| 읽기 캐시 지우기 | web-u2 `SettingsPage` 출처 표 아래(실제 모드일 때만) | [읽기 캐시 지우기] 단추와 한 줄 설명. 누르면 결과 알림 | BR315.5 |

## 2. 상태와 데이터

- 알림 둘은 지금처럼 셸 상태(`GET /status`, 10초마다, 읽는 중이면 1초마다)에서 온다. 진행이 있는 동안에는 1초 간격을 쓴다. 진행 값이 사라지면 10초 간격으로 돌아간다.
- 진행 막대의 %는 반올림한 정수다. bytesSeen이 0이면 막대 대신 "파일 {n}/{m}"만 보인다(0으로 나누지 않음).
- 시각은 화면 언어의 날짜·시각 형식(지금 쓰는 시각 형식 도우미)이다. 같은 시각은 알림과 특이점 배지에서 같은 글자다.
- 큰 파일 목록과 두 단추는 실제 데이터 모드에서만 보인다. 샘플 모드에는 캐시가 없고, 샘플 데이터에는 큰 파일이 없다.

## 3. 상호작용

| 동작 | 결과 |
|---|---|
| [이 파일 읽기] | `POST /sources/:sourceId/large-files` `{ relPath }`. 202면 "읽기를 시작했습니다" 알림, 단추는 그 줄에서 사라진다(다음 읽기 결과로). 400·409·네트워크 오류면 지금 셸 오류 알림 방식 |
| [읽기 캐시 지우기] | `POST /read-cache/clear`. 202면 "읽기 캐시를 지웠습니다. 처음부터 다시 읽습니다" 알림. 409면 "읽는 중이라 지금은 지울 수 없습니다" |
| 두 단추가 요청 중 | 단추 `loading`, 두 번 눌러도 요청은 하나 |

## 4. 접근성

- 진행 막대는 Cloudscape `ProgressBar`의 라벨(출처 id)과 값 글자를 쓴다. 이름 없는 meter가 없다(U38 GaugeCell 규칙과 같음).
- 읽는 중 알림의 진행 값은 1초마다 바뀌므로 `aria-live`로 읽히지 않게 한다. Flashbar 항목의 `ariaRole`은 지금 알림과 같고, 진행 값 자체는 막대의 값으로만 전한다.
- 오래됨은 배지 글자("오래됨")와 시각 글자로 전한다. 색만으로 뜻을 전하지 않는다.
- 두 단추는 키보드(Enter·Space)로 쓸 수 있고 접근 이름이 보이는 글자와 같다.
- e2e는 샘플 모드에서 `page.route`로 `GET /status`의 progress·staleSources, `GET /sources`의 largeFiles를 가짜로 돌려주고 axe(라이트·다크)를 돌린다.

## 5. 문구 (ko / en)

| 키(이름은 코드 생성에서 정함) | ko | en |
|---|---|---|
| 실패 줄 덧붙임 | 마지막 정상 데이터 {time} 기준 | last good data as of {time} |
| 읽는 중 알림 제목 | 기록을 읽는 중입니다 | Reading records |
| 진행 보조 | 파일 {done}/{seen} | Files {done}/{seen} |
| 지금 보이는 데이터 | 지금 보이는 데이터: {time} 기준 | Data shown: as of {time} |
| 오래됨 배지 | 오래됨 | Stale |
| 배지 시각 | {time} 기준 | as of {time} |
| 큰 파일 목록 제목 | 읽지 않은 큰 파일 | Large files not read |
| 큰 파일 단추 | 이 파일 읽기 | Read this file |
| 캐시 단추 | 읽기 캐시 지우기 | Clear read cache |
| 캐시 설명 | 앱을 다시 켤 때 이어 읽으려고 저장한 읽기 결과를 지웁니다 | Removes the saved read results used to resume after a restart |
| 캐시 지움 알림 | 읽기 캐시를 지웠습니다. 처음부터 다시 읽습니다 | Read cache cleared. Reading again from the start |
| 캐시 busy | 읽는 중이라 지금은 지울 수 없습니다 | Cannot clear while reading |
| 큰 파일 시작 알림 | 읽기를 시작했습니다 | Reading started |
