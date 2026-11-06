# 보안 요구사항 — U9 요구사항 추적

> 입력: `construction/u9-traceability/functional-design/{rules.md BR90.1~BR90.4·BR92.2·BR93.1~BR93.4, functional-spec.md, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR2: 새로 읽는 파일에도 경로 안전·읽기 전용, traceability.json 1MB·요약 2MB·인텐트당 200개, 글자로만 그림; NFR4, NFR5, NFR11), `inception/contract-design/contract-summary.md`(C15~C18, nodePath 규칙 "파일 시스템에 닿지 않음"), `inception/domain-design/decisions.md`(ADR-004), `src/server/record-reader/{safe-fs.ts, limit.ts}`, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`.
>
> 새 표면: 기록 출처 안의 새 파일 읽기(읽기만), 새 경로 셋(읽기만), 새 화면 둘. 기록 안의 글자는 신뢰하지 않는 입력이다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.31 | 경로 안전: readIntentTrace는 지난 안전 fs로만 읽는다. 인텐트 폴더 아래 정해진 경로(BR90.1)만, 출처 루트 밖 실제 경로(심볼릭 링크 포함)는 unsafe-path로 빼고, 쓰기·지우기·만들기는 하지 않는다. 읽을 경로는 스냅샷의 인텐트 위치에서만 만들고 요청 값으로 만들지 않는다 | 읽기 시험(루트 밖 링크, `..` 이름 폴더), ESLint(쓰기 fs 금지 — 지난 record-reader 규칙) |
| NFR2.32 | 크기·개수 한도: traceability.json 하나 1MB, build-and-test-summary.md 하나 2MB, 인텐트 하나 200개, 인텐트 하나의 총 읽기 16MB(넘는 파일부터 too-large로 뺌 — 한도 단위는 인텐트 하나, 목록 전체가 아님). 한도 값은 상수 하나씩이고 시험이 확인한다 | 읽기 시험(경계 값 바로 위·아래) |
| NFR2.33 | 입력 검사: `intentKey`는 지금 스냅샷에 있는 키만(없으면 404), `path`는 C16 정규식·512자·정해진 kind(아니면 400), `offset`은 0 이상 정수(아니면 400), 모르는 쿼리 이름 400. 400 응답은 details.fields 이름만(값 되돌리지 않음). nodePath는 사슬 안 조회 키로만 쓰고 파일 경로로 바꾸지 않는다 | 경로 시험(문법 벡터 맞음·틀림, 긴 값, `../`, 퍼센트 깨짐) |
| NFR2.34 | 글자로만 그리기: 기록에서 온 글자(ID, label, target, 경로, 판정 증거)는 React 글자 자식으로만 그린다(`dangerouslySetInnerHTML`·Markdown 해석 없음). 줄 글자 500자·ID 200자·상세 300자로 서버가 자른다 | 화면 시험(마크업 글자 벡터), ESLint `react/no-danger` |
| NFR2.35 | 응답·로그 내용: 읽기 문제의 파일 경로는 인텐트 폴더 기준 상대 경로만(출처 루트·워크스페이스 절대 경로 없음), 이유는 정해진 값만(파일 내용 없음). 로그는 경로 틀·상태·시간·수만(값·ID·경로 없음). 응답은 cache-control no-store | 경로 시험(응답에 절대 경로 없음, no-store), 로그 대역 시험 |
| NFR2.36 | CSP·바인딩 그대로. 화면은 같은 출처 `/api/v1`만 부르고 새 외부 자원이 없다. 반원 게이지는 U10 SVG | 지난 CSP·바인딩 시험, 끝-끝 CSP 위반 0건 |
| NFR4.31 | 샘플 추적 기록(세 인텐트)과 시험 데이터는 지어낸 값이다. 저장소 검사 시험이 샘플 trace 파일에 실제 이름·이메일·주소 꼴이 없는지 본다(AC1.5.2) | 저장소 검사 시험 |
| NFR5.31 | 조회 전용: readIntentTrace·TraceIndex·경로는 읽기만 한다. 샘플 데이터 추가 말고는 기록 파일을 만들거나 바꾸지 않는다 | ESLint(서버 단위 쓰기 모듈 금지), 코드 리뷰 |
| NFR11.31 | 경계: 기록 형식 해석(traceability.json·판정 표)은 record-reader 안에만. `src/server/u9-traceability/`는 record-reader `index.ts`, snapshot, U3 `directory.ts`, shared contracts만 가져오고 U4·U5·U8을 가져오지 않는다. `src/web/u9-traceability/`는 다른 단위 화면 파일을 가져오지 않는다(숫자 자리·라우트 등록만) | ESLint, 경계 린트 시험 |
