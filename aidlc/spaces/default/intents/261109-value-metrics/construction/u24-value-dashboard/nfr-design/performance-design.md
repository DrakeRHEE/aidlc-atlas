# 성능 설계 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/nfr-requirements/performance-requirements.md`(NFR1.241~242·NFR6.241), `construction/u24-value-dashboard/functional-design/{functional-spec,rules}.md`(W1·BR227.1).

## 요청·캐시 (NFR1.242)

- u10 전용 훅 — 모듈 수준 캐시, **캐시 키에 앱 틀 `dataVersion`을 포함**(`'org'#<dataVersion>` | `<intentKey>#<dataVersion>` — 설계 검토 R-01): 출처 전환·다시 읽기·스냅숏 변경은 기존 useRequest와 같은 신호(`dataVersion`)로 자동 무효화되어 같은 화면의 히어로·u10 숫자가 어긋나지 않는다. 중복 억제로 **방문·버전당 1회**.
- **명시적 무효화는 기준선 PUT 성공 하나뿐** — 훅이 내보내는 `invalidateValueInsights()`를 BaselineSettingsSection이 저장 성공 시 호출한다(출처 전환 비움은 dataVersion이 대체 — 별도 신호 불필요).
- **수명·경합(설계 검토 R-05)**: 구독 수가 0이 되면 **다음 틱에** 삭제(StrictMode 이중 마운트의 즉시 삭제 방지)하고 진행 중 요청은 남긴다. 비울 때 **세대 번호**를 올려, 그보다 앞서 출발한 응답은 캐시에 쓰지 않는다(PUT 직후 낡은 GET 응답의 역주입 방지). **실패는 캐시에 남기지 않음**(재방문 시 재시도).
- 단위 시험 4개: 같은 방문 1회 / 저장 뒤 재방문 새 요청 / 실패 뒤 재방문 재시도 / **dataVersion 변경 시 새 요청**.

## 첫 표시 (NFR1.241)

- 3초 측정 대상은 기존 그대로(조직 링크) — u10 부품은 독립 로드(NFR1.24 원칙). 기존 /dashboard 요청 경로 불변.
- 부품 코드는 처음부터 lazy 분리(NFR10.241)라 첫 페인트에 u10 부품 JS가 끼지 않는다.
- **Suspense fallback(설계 검토 R-03)**: 카드 자리(보증·절감)는 부품 안 스켈레톤과 같은 높이의 스켈레톤 fallback, 리드 블록·요약 탭 줄·규모 행은 한 줄 높이(또는 null) — 스피너→스켈레톤→내용으로 높이가 흔들리지 않게. AC7.2.2(빈 띠) e2e는 **u10 부품이 보인 뒤** 잰다.

## 견고성 (NFR6.241)

- 순수 표시 계산(insights-view)은 빈 값·null·모르는 키에서 던지지 않고 생략 결과를 돌려준다 — 경계 입력 단위 시험.

## Assumptions & Open Questions

- 없음.
