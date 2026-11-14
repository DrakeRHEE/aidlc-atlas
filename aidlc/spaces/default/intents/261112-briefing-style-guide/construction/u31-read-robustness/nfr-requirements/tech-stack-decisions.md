# 기술 선택 — U31 u31-read-robustness

> 입력: `construction/u31-read-robustness/functional-design/{functional-spec,rules,entities,frontend-components}.md`, `inception/requirements-analysis/requirements.md`(NFR3, NFR4, NFR5, NFR7, NFR9, NFR10, NFR11, NFR12), 코드 지식 기반 `technology-stack.md`, 확정 팀 관행(Code Style: 실행 의존은 허락된 것만, 코드 주석·식별자 영어, 경계는 `eslint.config.js`. Testing Posture: test-after, 줄 80%, PATH_TARGETS 95%, axe 0건, 기대값만 고치고 단언 수 유지, 시간 시험은 perf 프로젝트), `vitest.config.ts`(PATH_TARGETS 57, perf 7파일).

## 1. 선택

| 대상 | 선택 | 이유 |
|---|---|---|
| 파일 읽기 | Node `fs/promises`의 파일 핸들(지금 `safe-fs.ts`의 `ReadHandle.read(위치, 길이)`) | 조각 읽기와 끝 16 KiB 읽기가 지금 인터페이스 그대로 된다. `FileInfo`에 `ino`만 더한다 |
| inode | `stat(..., { bigint: true })`의 `ino`를 10진 글자로 | 큰 inode가 Number로 바뀌며 정밀도를 잃는 것을 막는다 |
| 해시 | Node `crypto` SHA-256(지금 커서와 같음) | 새 의존 없음 |
| 캐시 형식 | JSON + 손으로 쓴 형식 검증기 | 새 의존(스키마 라이브러리) 없이 지금 `isWorkspaceResult` 같은 검증 관행을 따른다 |
| 원자 쓰기 | 앱 설정 `sections.ts`의 쓰기 도우미를 함께 쓰거나 같은 순서를 따름 | 임시 파일 'wx' 0600 → fsync → 이름 바꾸기 → 폴더 fsync가 이미 시험돼 있다 |
| 진행 막대 | Cloudscape `ProgressBar`(이미 진입에 있음, U38 GaugeCell) | 새 부품·라이브러리 없음 |
| 오래됨 배지 | U38 `TintedBadge`(neutral) | 새 색 없음 |
| 지연 청크 | 새 `read-settings`(설정 화면의 큰 파일 목록·캐시 지우기), U32 `LazyPlace` 방식 | 설정 화면은 진입에 있어 그대로 두면 진입이 커진다 |
| 가짜 시계 | 주입한 시계 함수(`now`, 지연 타이머 만들기·지우기)로 정한다. 시험은 가짜 시계와 가짜 핸들(가짜 파일 시스템)만 쓰고 실제 파일 입출력과 섞지 않는다 | 진척 시계·제때 시점 시험이 실제 시간에 흔들리지 않는다. Vitest 가짜 타이머를 실제 `fs/promises`와 섞으면 흔들리기 쉽다(검토 Minor) |

## 2. 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR7.311 | 새 실행 의존은 없다. `package.json`의 dependencies·devDependencies가 바뀌지 않는다. | `package.json` diff 없음 |
| NFR11.311 | 기록 해석은 지금처럼 `src/server/record-reader/` 안에만 둔다(조각 읽기, 끝 16 KiB 검증, 크기 상한). record-reader는 여전히 쓰기를 하지 않는다. 캐시 읽기·쓰기는 다시 읽기 관리자 쪽(`src/server/reread/`)에 두고, 앱 데이터 폴더 경로는 `app-settings`에서 받는다. 새 경계는 NFR Design이 `eslint.config.js` 블록으로 정한다(record-reader가 app-settings·캐시 모듈을 가져오지 않음, 웹 u2가 지연 청크 밖에서 `read-settings` 내용을 가져오지 않음). 그때 지금 `reread/`에 걸린 경계(쓰기 금지 등)가 있는지 확인하고, 캐시 모듈의 쓰기 허용 범위(앱 데이터 폴더의 `read-cache/`만)를 함께 정한다. | ESLint 경계 시험, 코드 검토 |
| NFR9.311 | 줄 커버리지 80%, PATH_TARGETS 95%를 지킨다. 이 단위가 새로 만드는 순수 파일은 경로 목표 95% 이상이고, 이 단위가 소유한다. 대상은 상태 표(출처 상태·partial·staleSources 계산), 캐시 형식·검증, 조각 줄 나누기, 오류 로그 필드, 진척 시계다(파일 이름은 NFR Design). PATH_TARGETS는 57에서 그만큼 는다. 이 단위가 고치는 공유 파일(`record-reader/safe-fs.ts`·`cursor.ts`·`index.ts`·`limit.ts`, `reread/manager.ts`, `snapshot/*`) 가운데 이미 PATH_TARGETS에 있는 경로는 소유 단위가 아니어도 전체 실행과 소유 단위 실행에서 95%를 지킨다(팀 관행). 소유 목록은 바꾸지 않는다. | `npx vitest run --coverage tests/u31-read-robustness`, 소유 단위 한정 실행, `vitest.config.ts` |
| NFR9.312 | 시험은 바깥 모델·네트워크를 부르지 않는다. 시간 시험은 가짜 시계로 하고, 실제 시간이 필요한 것(NFR1.315·1.316)만 perf 프로젝트에 둔다(7 → 8파일). 64 MiB 같은 큰 파일은 실제로 만들지 않고 가짜 stat·가짜 핸들로 본다. 이 단위의 새 시험이 CI verify 시간을 1분 넘게 늘리지 않는다(지금 Node 22 약 27분, 제한 45분, 38분 넘으면 작업 나누기). | `npm run verify`, CI 시간 |
| NFR5.311 | 응답 모양은 더하기만 한다. `Meta.staleSources`는 오래된 출처가 있을 때만, `ReadStatus.progress`는 읽는 출처가 있을 때만, `Source.largeFiles`는 뺀 파일이 있을 때만 싣는다. `SourceStatus`에 `reading`이 더해진다. 기존 `*_REQUIRED_FIELDS`는 그대로다. 기존 시험의 기대값이 바뀌면(관리자 로그 줄에서 message가 빠짐, 모두 실패 경로, partial 계산이 스냅샷으로 옮김) 이유를 코드 요약에 적고 단언 수를 유지한다. | 기존 시험 녹색, 코드 요약 이동표 |
| NFR4.311 | 새 문구(frontend-components.md 5절 13쌍)는 모두 ko·en이고, 지금 접두사 규칙(그 단위 접두사)을 따른다. | 문구 쌍 시험 |
| NFR3.311 | 읽는 중 알림·실패 줄·특이점 배지·설정의 큰 파일 목록과 두 단추에 axe 위반이 등급과 상관없이 0건이다(라이트·다크). 진행 막대는 이름이 있고, 1초마다 바뀌는 값이 화면 읽기 프로그램에 계속 읽히지 않는다. 단추는 키보드로 쓸 수 있다. | e2e(샘플 모드 + `page.route` 가짜 응답), 화면 시험 |
| NFR12.311 | 새 화면 코드는 U37 토큰만 쓰고 새 색·간격 값이 없다. U37 정적 스타일 시험이 0건이고 허용 목록은 그대로 비어 있다. | U37 정적 시험 |

## 3. 해당 없음

| 요구 | 이유 |
|---|---|
| NFR10 비용 통제 | 바깥 모델을 부르지 않는다 |
