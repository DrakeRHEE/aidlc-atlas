# 보안 요구 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/functional-design/functional-spec.md`(7절 사람 이름·라벨), `rules.md`(BR325.1~325.2, BR327.1, BR328.1, "뒤 단위에 넘기는 제한"), `inception/requirements-analysis/requirements.md`(NFR2, FR7.4), `inception/contract-design/contract-summary.md`(C48, C60), 코드 지식 베이스 `technology-stack.md`, project.md Forbidden(실제 사내 데이터 커밋 금지, 기록 원문 바깥 전송 금지, 원문 로그 금지), 확정 팀 관행(Deployment — 127.0.0.1, Host·Origin 검사, CSP 그대로; Code Style — 경계는 ESLint).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.321 | 읽기 전용이다. 새 deferred-backlog 읽기는 stat으로 크기를 확인한 뒤(64 KiB 상한) 읽고, 쓰지 않는다. 읽는 경로는 출처 루트 안의 `aidlc/spaces/<space>/knowledge/aidlc-shared/deferred-backlog.md`뿐이다. 기존 경로 안전 규칙(루트 밖 탈출 금지, 심볼릭 링크 처리)을 그대로 따른다. | record-reader 시험(상한 넘음 → 읽기 문제, 루트 밖 링크 → 읽지 않음), 쓰기 함수 가져오기 0건(경계 린트) |
| NFR2.322 | 응답에 사람 이름이 없다. 승인·지적 특이점은 인텐트 대상이고, 근거는 수만 있다. 대상 라벨은 인텐트 라벨, 단계 이름, 스페이스 이름이다. 미룬 항목 라벨은 행 제목(기록 글자)이다. 이 API는 127.0.0.1 화면에만 간다. | 계약 시험: 데모 세계의 응답 JSON에 매핑표의 사람 이름·이메일 표본이 0건 |
| NFR2.323 | 미룬 항목의 메모 칸 글자는 응답·로그 어디에도 없다. | 데모 deferred-backlog 표본(메모 칸 글자)이 응답 직렬화 결과에 0건(AC1.4.2) |
| NFR2.324 | 로그에는 이름·수·시간만 남긴다. 기록 글자(행 제목, 라벨)는 남기지 않는다. 고정 시각이 잘못됐을 때의 로그도 이름만이다. | 로그 감시 시험: 로그 인자에 표본 글자 0건 |
| NFR2.325 | 범위 매개변수는 기존 키 규칙(길이·모양)으로 검사한다. 둘 다 있으면 400, 모르는 키는 404다. 오류 본문은 기존 C1 모양이고 내부 정보를 더 내지 않는다. | 경로 시험(400·404·409) |
| NFR2.326 | 새 서버 폴더 `src/server/u11-briefing/`는 앞 번호 단위의 문과 snapshot만 가져온다. 바깥 네트워크(`fetch`·http 클라이언트)·프로세스·파일 쓰기를 가져오지 않는다. 웹 쪽 u3·u4는 `u11-briefing`을 가져오지 않고 자리 등록만 받는다. 경계 메시지에는 `u11-briefing` 전체 이름을 쓴다. | `eslint.config.js` 새 경계 블록 + 경계 시험(기존 lint-boundaries 시험 방식) |
| NFR2.327 | 데모 데이터(BR328.1)는 지어낸 값만 쓴다. 실명·이메일·사내 데이터가 없다(project.md Forbidden). | 데모 파일 검토, 기존 데모 감사 검사 녹색 |

## 위협 메모

- **미룬 항목 라벨이 바깥으로 나가는 위험.** 브리핑 사실 묶음(U33)이 이 목록을 쓰면 행 제목(기록 원문)이 Bedrock으로 나갈 수 있다. U33은 결정 대기(미룬 항목)의 라벨을 싣지 않고 종류·개수만 싣는다. 이 제한은 rules.md "뒤 단위에 넘기는 제한"에 있고, U33 FD가 시험으로 확인한다.
- **아주 큰 deferred-backlog로 서버가 느려지는 위험.** 64 KiB 상한과 stat 먼저 읽기로 막는다.
- **projectKey에 절대 경로가 든 샌드박스 키.** 키가 응답의 대상 키와 링크에 그대로 들어간다. 로컬 화면 전용이라 바깥 노출은 없다. 사실 묶음(U33)은 이 키를 쓰지 않는다(U34 가명 처리 범위).
