# 인프라 명세 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md, logical-components.md}`, `construction/u9-traceability/functional-design/functional-spec.md`, `inception/domain-design/components.md`(RecordReader·TraceIndex·TraceScreens·DemoData — 같은 Node 프로세스), `inception/domain-design/decisions.md`(ADR-004와 보충), `inception/contract-design/contract-summary.md`(C15~C18), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`), 지금 코드 `src/server/main.ts`.

## 배포 대상

새 인프라는 없다. U9는 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)에 서버 단위 하나와 화면 단위 하나를 더한다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 새 서버 경로 | `GET /api/v1/intents/:key/trace`, `GET /api/v1/intents/:key/trace/nodes`, `GET /api/v1/trace/intents`(읽기만, no-store) |
| 새 읽기 | 기록 출처 안 인텐트 폴더의 단계별 `traceability.json`과 `construction/build-and-test/build-and-test-summary.md`(읽기 전용 안전 fs, 한도 1MB·2MB·200개·인텐트 16MB) |
| 서버 메모리 | 상세 사슬 LRU(20개·coverage 50,000줄), 목록 요약(스냅샷당 하나), 인텐트 요약 재사용 Map — performance-design 4절 |
| 뒤에서 도는 일 | 1초 감시 타이머(unref) + 스냅샷이 바뀐 뒤 5초 쉬면 목록 요약 미리 만들기(ADR-004 보충). 종료 때 `close()`로 멈춤 |
| 정적 자원 | Vite 빌드 묶음(같은 출처 `/assets`), 추적 화면은 지연 불러오기 묶음 |
| CSP | 바뀌지 않음 |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음 |

## 연결

`src/server/main.ts`: `createU9({ store: manager, directory: u3.directory, logger, fsFor: options.readOptions?.fsFor })`를 만들어 `routes`에 더한다. 감시 타이머는 createU9 안에서 시작하지 않고 `app.listen` 성공 뒤 `u9.start()`로 시작한다. `u9.close()`는 감시 타이머를 멈추고, 진행 중 미리 만들기·읽기의 AbortSignal을 끊고, 그 약속이 끝나기를 기다린 뒤 돌아온다. main.ts는 정상 종료 `close()`와 listen 실패 경로 둘 다에서 `manager.close()`와 같은 자리, `app.close()` 앞에 `await u9.close()`를 부른다(리뷰 R-01). 시험(cicd-pipeline 2절): close 뒤 타이머·진행 중 읽기 없음. 화면은 단위 등록 목록에 U9 `register.ts`를 더한다.

## 환경 차이

로컬 한 환경뿐이다. 샘플 모드·실제 모드 모두 같은 경로(스냅샷 `workspaces[].rootPath` + `createSafeFs`)로 읽는다. 샘플 모드에서는 `demo/workspaces/`의 세 인텐트에 trace 기록이 있다. 끝-끝 시험은 샘플 모드만 쓰고 출처를 바꾸지 않는다(정리할 것 없음). 규모 시험(node)은 임시 폴더를 직접 읽고 afterAll에서 지운다.

## 되돌리기

문제가 생기면 직전 `main` 커밋(U12, f4383a9)을 체크아웃해 같은 `npm start`로 띄운다(team.md). 저장 데이터 형식이 바뀌지 않아 되돌릴 데이터가 없다. 샘플 trace 파일은 그 커밋으로 함께 사라진다.
