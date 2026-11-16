# 관측 설계 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/nfr-requirements/observability-requirements.md`(NFR2.350, NFR9.341), `security-requirements.md`(NFR2.349), `security-design.md` 6절, U33 `service.ts`의 `logBriefing`·`BriefingLog` 줄 모양, `src/server/http/app.ts`(오류 처리기).

- **로그 줄:** 새 줄이 없다. U33 `BriefingLog`의 줄 종류와 필드(숫자·코드·범위 종류·언어)가 그대로다. 사람 문 실패는 서버 오류 처리기의 500 줄이다. 처리기는 `HttpError`가 아니면 `{ name, ...errorCodeOf(err) }`만 남긴다. LC8이 오류를 `BriefingPeopleDoorError`로 바꾸므로, 그 줄에는 그 이름만 남는다. 이름 글은 없고, 어느 문이 실패했는지는 알 수 있다(검토 R-07).
- **시험용 관측 값:** 서비스에 시험용 읽기 전용 값 둘을 더한다. U33 `entryCount`·`packBuilds`와 같은 방식이다.
  - `pseudonymTableCount`: 가명표 수. LRU 상한 시험이 쓴다.
  - `matcherBuilds`: 바탕 이름 찾기 색인을 만든 횟수. `(snapshotId, mappingVersion)` 메모 시험이 쓴다.
  - 둘 다 화면·로그·API로 내보내지 않는다.
- **경보·대시보드:** 없다(로컬 앱). 실제 데이터의 확인은 Build and Test의 수동 1회가 맡는다. 그 기록에는 모델·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다(NFR12.341, 팀 관행 Q3 B).
