# 모니터링 설계 — U43 u43-space-status-glossary

> 입력: 이 단위 NFR 설계 `observability-design.md`(OD-1·OD-2), `reliability-design.md`(RD-1~RD-3), `logical-components.md`(실패 영역), 계약 C49.
>
> 로컬 앱이라 경보·대시보드는 없다. 새 로그 줄 종류도 없다.

| 볼 것 | 어디서 | 보이는 것 |
|---|---|---|
| 팀 상황 계산(NFR12.431) | 로그 `anomalies-computed`(U32 줄, 공유 계산이라 한 줄) | 인텐트 수, 특이점 수, high 수, 걸린 시간, 읽기 상태 |
| 요청 실패 | HTTP 오류 처리기 줄 | 경로·코드(409 다시 시도 소진, 500) |
| 청크 실패 | 브라우저 콘솔 경고(`LazyPlace` `errorLog`) | 청크 이름. 원문 없음 |
| 오래된 데이터 | 카드의 small 한 줄 | '마지막으로 읽은 데이터 기준' |
| 캡처 점검(NFR12.432) | Build and Test 표. 캡처는 git이 무시하는 `test-results/`에 둔다(팀 관행 Q11 B) | 팀 상황(샘플, 1440px, 라이트·다크), 풀이 여섯 글자 |

**판정 시험**
- 정상 경로 e2e의 `watchProblems`(콘솔 오류·4xx/5xx 0건)
- 두 경로를 동시에 부를 때 하나의 서비스 시험이 둘을 함께 단언한다(검토 Minor). `builds` 1회와 `anomalies-computed` 로그 줄 1줄이다.
