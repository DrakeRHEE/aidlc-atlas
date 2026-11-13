# 신뢰성 요구 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/functional-design/functional-spec.md`(3절 읽기 상태, 4절 화면 상태, 7절 경계), `rules.md`(BR322.3, BR323.2, BR325.1, BR327.1), `inception/requirements-analysis/requirements.md`(NFR6, FR7.4), U30 `withStableSnapshot`·`useResource`·`LazyPlace`.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR6.321 | 출처 일부를 읽지 못해도 목록은 나온다. 읽은 출처의 특이점은 그대로 내고, readState는 partial이다. 범위의 출처를 하나도 읽지 못하면 unreadable이고, 화면은 "읽지 못함"을 보인다(0건과 다름). | 경로 시험: 출처 실패 세계 → partial·unreadable(BR322.3 결정표의 줄마다) |
| NFR6.322 | deferred-backlog가 크기 상한을 넘거나 읽기 오류가 나면 그 파일만 건너뛰고 읽기 문제로 남긴다. 다른 특이점은 그대로다(AC1.4.4). | record-reader 시험 + 경로 시험 |
| NFR6.323 | 스냅샷이 바뀌는 중이면 U30 헬퍼가 다시 시도한다. 다섯 번 모두 실패하면 기존과 같은 409 READ_IN_PROGRESS다. 시도 안에서 던진 오류(404 등)는 재시도하지 않는다. | 경로 시험: 스냅샷이 계속 바뀌는 가짜 → 409 |
| NFR6.324 | 화면 실패는 자리 안에 남는다. 요청 실패와 청크 실패 모두 그 자리의 문구와 [다시 시도]이고, 셸 알림이나 다른 자리로 번지지 않는다. 대시보드 개수 실패도 대시보드의 다른 부분을 막지 않는다. | 화면 시험(useResource 실패, LazyPlace 청크 실패) |
| NFR6.325 | 판정 결과에 같은 id가 둘이면 판정 함수가 오류를 던진다(BR323.2 유일성 불변식). 이것은 코드 잘못이므로 시험이 막는다. 실제로 나면 기존 서버 오류 처리로 500이 되고, 로그에는 이름만 남는다. | 불변식 단위 시험 |
| NFR6.326 | 고정 시각(샘플 모드)이 없거나 잘못됐으면 readAt으로 대신하고 계속한다. 멈추지 않는다. | 단위 시험 |
