# 견고성 요구 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/functional-design/{functional-spec,rules}.md`(BR345·BR347·BR349, 4절 상태 전이), `inception/requirements-analysis/requirements.md`(NFR6, FR7.1), `inception/domain-design/decisions.md`(ADR-006·008), U31 `snapshot/freshness.ts`, U33 `service.ts`(`decide`, `RETRY_ATTEMPTS`, `BriefingRetryError`).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR6.341 | 사람 문·결정 문이 실패하면 닫힌 쪽으로 실패한다(NFR2.347). 묶음을 만들지 않고 포트를 부르지 않는다. 문이 던지면 500(서버 오류 처리기)이고, 스냅샷이 계속 다르면 409(`BriefingRetryError`)다. 화면 카드는 지금 U33의 요청 실패 표시(`briefing-post-failed` 등)를 보인다. 특이점 목록, 브리핑 카드 밖 화면, 다른 범위의 브리핑은 그대로다. | 서비스 시험(사람 문 던짐 → 500·포트 0회, 늘 다른 스냅샷 → 409·포트 0회, 특이점 API 200) |
| NFR6.342 | 출처 하나가 실패해 마지막 정상 데이터로 남은 범위는 사실 묶음에 `stale: true`와 `staleAsOf`(그 출처의 `lastGoodAt`)를 싣는다. 시간 값은 마지막 정상 시각에서 잰다(BR349). 오래된 동안 해시가 그대로라 같은 내용으로 다시 부르지 않는다. 출처가 돌아오면 해시가 바뀌어 '데이터가 바뀜'으로 보인다. 다른 프로젝트 범위의 묶음은 정상이다. | 재료·서비스 시험: 출처 둘 중 하나 실패 → 그 범위만 stale, 시간이 지나도 해시 같음, 돌아오면 해시 바뀜 |
| NFR6.343 | 가명표가 없는 이전 브리핑은 다른 묶음의 표로 되돌리지 않는다. 가명을 그대로 두고 `pseudonymsKept: true`를 싣는다(BR347.3). 잘못된 실명이 보이는 일은 0건이다. | 서비스 시험: 표를 비운 뒤 dataChanged 응답, 번호를 바꾼 표가 있을 때 그것을 쓰지 않음 |
| NFR6.344 | 앱을 다시 켜면 캐시 항목은 디스크에서 다시 읽힌다(U33 그대로). 가명표는 비어 있고, 지금 묶음의 표는 첫 요청에서 다시 만들어진다. 같은 입력이면 같은 번호라(BR345.1) 지금 데이터의 캐시 브리핑은 다시 켠 뒤에도 바르게 되돌려진다. | 서비스 시험: 서비스를 새로 만들고 같은 디스크 캐시로 GET → done 응답이 실명, `pseudonymsKept` 없음 |
| NFR6.345 | 판 번호를 올렸으므로(BR341.3), U33 판의 캐시 항목은 적중하지 않는다. 보관 규칙(U33의 보관 기간·개수)으로 지워질 때까지 디스크에 남지만, 읽혀도 쓰이지 않는다. 되돌려 옛 버전(`v0.4.0`이나 U34 직전 커밋)을 띄우면 새 판의 항목은 적중하지 않는다. 그 가운데 새 출처(사람 사실)가 든 항목은 옛 디코더가 `corrupt`로 거부하고 지운다. 로그 줄 하나가 남을 뿐 오류는 아니다(인프라 설계 검토 Major 1). | 캐시 시험(옛 판 키는 적중 안 함). 되돌리기 동작은 infrastructure-specification.md 4절에 적고 코드 검토로 확인한다(옛 코드는 시험할 수 없음) |
