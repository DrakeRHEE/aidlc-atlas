# 관측 요구 — U43 u43-space-status-glossary

> 입력: 이 단위 기능 설계 `functional-design/rules.md`, `inception/requirements-analysis/requirements.md`(NFR12), 지금 코드의 HTTP 오류 처리기와 `LazyPlace` `errorLog`.
>
> 로컬 앱이라 지표·경보는 없다. 새 로그 줄도 두지 않는다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR12.431 | 팀 상황 요청 실패는 기존 HTTP 오류 처리기 줄(경로·코드)로만 남는다. 자리 청크를 불러오지 못하면 기존 `LazyPlace` `errorLog`(브라우저 콘솔 경고 한 줄, 원문 없음)로 남는다. 풀이 청크도 같은 방식이다. | e2e `watchProblems`: 정상 경로에서 콘솔 오류 0건 |
| NFR12.432 | Build and Test 캡처 점검 목록에 둘을 더한다. 하나는 팀 상황 카드(샘플 모드, 라이트·다크)다. 다른 하나는 풀이 글자 여섯이다. 요청자가 실제 계산과 맞는지 본다(FD Assumptions). | Build and Test 기록 |
