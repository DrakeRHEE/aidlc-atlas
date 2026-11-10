# 보안·품질 요구 — u23-value-server

> 입력: `construction/u23-value-server/functional-design/{functional-spec,rules,entities}.md`(BR213.4~213.5·BR217.3), `inception/requirements-analysis/requirements.md`(NFR2·NFR4·NFR5), `inception/contract-design/contract-summary.md`(C41 검증·오류), `inception/practices-discovery/team-practices.md`, codekb `architecture.md`(기존 http 경계·app-settings 쓰기 규칙).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.231 | 새 경로 두 개(`/value/insights`, `/value/baseline`)는 기존 http 경계를 그대로 거친다 — `127.0.0.1` 바인딩, Host·Origin 허용 목록, CSP 완화 없음, 기존 오류 모양. **PUT 경로는 쓰기라 추가로**(검토 R-04): Origin 누락 거절, 본문 크기 상한(기존 쓰기 경로와 같은 값), `application/json` 외 content-type 거절 | NFR2, 기존 쓰기 경로(설정·카탈로그 저장)의 검사 | 통합 시험(잘못된 Host·Origin 거절 + PUT의 Origin 누락·큰 본문·잘못된 content-type 거절) |
| NFR2.232 | 기준선 저장은 닫힌 스키마로 받는다 — 알 수 없는 필드·형식 위반은 400으로 거절하고, 양수·통화 목록 검증을 서버가 한다(화면 검증은 UX일 뿐) | NFR2, BR213.4, 계약 C41 | 단위·통합 시험(0·음수·문자열·알 수 없는 통화·여분 필드) |
| NFR2.233 | 응답·로그에 사람 이름·기록 원문이 들어가지 않는다 — 수·비율·열거 값·ISO 시각만 | NFR2, BR217.3 | 응답 필드 검사 시험(기존 방식), 로그 문자열 시험 |
| NFR2.234 | 기준선 구역도 기존 비밀 값 차단 경로를 통과해 저장된다 — 기준선에는 문자열 필드가 없어(통화는 열거) 실제 차단은 닫힌 스키마(NFR2.232)가 담당하고, 이 행은 **새 구역이 기존 쓰기 보호를 우회하지 않음**을 요구한다(검토 R-04) | NFR2, 기존 `secret-guard` | 코드 검토(기존 저장 경로 사용) — 별도 시험 없음, 거절 시험은 NFR2.232가 소유 |
| NFR4.231 | 샘플 모드 기준선 기본값은 전부 지어낸 값이다 — 실제 사내 수치·이름 없음 | NFR4, FR12.2, BR213.6 | 저장소 검사(샘플 값 리뷰) + 시험 데이터 전수 지어냄 |
| NFR5.231 | 이 단위의 쓰기는 앱 데이터 폴더의 `baseline`·`baseline-demo` 구역 **둘뿐**이다 — 기록 출처 폴더·저장소에는 쓰지 않는다 | NFR5, BR213.5 | 조회 전용 증명 시험(출처 폴더 해시 불변 — 기존 방식) |
| NFR5.232 | 파생 지표 조회는 쓰기를 전혀 하지 않는다(GET + 저장 금지 헤더) | NFR5 | 통합 시험(조회 후 데이터 폴더·출처 불변) |
| NFR9.231 | 새 순수 계산 파일(지렛대·절감·리드 조각·보증 집계, 델타 판정)은 **PATH_TARGETS에 100%로 등재**(소유 단위 `u23-value-server`) — 신설 순수 파일을 100%로 들여온 team.md 선례 그대로(검토 R-04로 값 확정). 줄 커버리지 80% 바닥도 유지 | NFR9, team.md(신설 순수 파일 100% 선례·기준 완화 금지) | vitest 커버리지 + 설정 시험 기대값 갱신 |
| NFR10.231 | 새 실행 의존 0 — `package.json`·`package-lock.json` 불변. 서버 단위라 진입 묶음에는 영향 없음 | NFR10 | 저장소 검사(두 파일 무변경) |
| NFR11.231 | 경계 유지: 기록 해석은 record-reader만(이 단위는 스냅샷·앞 번호 문만 읽는다), 시간 계산은 공용 시간 규칙만, 쓰기는 app-settings 구역만, **앞 번호 단위의 문만 가져온다**(ESLint 단위 목록에 새 폴더 행 추가) | NFR11, ADR-001 | ESLint 경계 시험 + 코드 검토 |

## 위협 고려

- **입력 주입**: 기준선 세 값은 숫자·열거뿐이라 문자열 주입 표면이 없다(NFR2.232).
- **정보 노출**: 응답에 개인정보가 없고(NFR2.233) 금액·비율만 나간다. 실제 모드의 수치는 로컬 바인딩 안에서만 보인다(NFR2.231).
- **쓰기 범위 확대**: 새 구역 둘 외의 쓰기는 없다(NFR5.231) — 출처 폴더 불가침이 시험으로 증명된다.
- 인증·인가: 이 앱은 로컬 단일 사용자라 기존대로 없다(요구 범위 밖).

## Assumptions & Open Questions

- 없음.
