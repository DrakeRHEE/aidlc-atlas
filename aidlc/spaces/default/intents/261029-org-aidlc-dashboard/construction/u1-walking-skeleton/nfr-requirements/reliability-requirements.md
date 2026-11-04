# 신뢰성 요구 — U1 걷는 뼈대

> 입력: `inception/requirements-analysis/requirements.md`(NFR6 견고성, NFR8 시간, NFR10 실행, NFR11 유지보수), `construction/u1-walking-skeleton/functional-design/rules.md`(BR1.1, BR1.4, BR1.5, BR2.2, BR4.1, BR4.2, BR5.4), team.md Deployment(되돌리기는 직전 태그·커밋으로).

로컬 앱이라 가용성 수치(SLA)는 두지 않는다. 대신 "어떤 입력에도 앱이 뜨고, 문제는 숨기지 않고 보인다"를 요구로 한다.

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.1 | 한 출처의 실패(폴더 없음, 기록 없음, 읽기 오류)가 다른 출처를 막지 않고, 응답 `meta.partial`과 화면 알림으로 보인다 (BR1.1, BR5.4) | 시험: 데모 폴더 하나를 없앤 시험 설정에서 나머지가 보이고 `partial = true` |
| NFR6.8 | 출처 하나를 읽는 데 10초 시간 제한을 둔다(네트워크 드라이브처럼 파일 읽기가 멈추는 경우). 넘으면 그 출처를 `failed(timeout)`로 두고 나머지로 앱을 띄운다. 제한을 넘긴 뒤 늦게 끝난 읽기의 결과는 스냅샷에 넣지 않고 버린다. 그래서 출처가 멈춰도 시작이 막히지 않는다(NFR6.1, NFR10.1). U1은 Git을 실행하지 않으므로 Git 명령이 멈출 일은 없다(NFR2.8) | 시험: 읽기를 일부러 멈추게 한 시험 출처가 timeout으로 표시되고 나머지는 정상 |
| NFR6.2 | 깨진 `intents.json`·표식 파일·다른 버전 상태 파일은 그 부분만 빠지고 읽기 문제로 센다. 앱은 멈추지 않는다 (BR1.4, BR1.5, BR2.2) | 시험: 각 경우의 시험 워크스페이스 |
| NFR8.1 | 시각은 UTC로 들고 있고, 화면에서 이 컴퓨터 시간대로 보인다. 시간대가 다른 시험 환경에서도 같은 결과 | 시험: `TZ=Asia/Seoul`과 `TZ=UTC`에서 같은 UTC 값, 다른 표시 |
| NFR10.1 | 문서화된 명령 하나(`npm start` = 필요하면 빌드 + `npm run serve`)로 뜬다. 처음 켤 때 설정이 없어도 데모 데이터로 뜬다 | 끝-끝 시험 |
| NFR10.2 | 포트 값이 범위 밖이거나 포트가 사용 중이면 띄우지 않고 이유와 고치는 법을 알린 뒤 0이 아닌 종료 코드로 끝낸다 (BR4.1, BR4.2) | 시험: 포트를 먼저 차지한 뒤 실행하면 안내 문장과 종료 코드 1 |
| NFR10.3 | 데모 기록이 하나도 없어도 앱은 뜨고 "데모 기록을 찾지 못했습니다"를 보인다 (BR5.4) | 시험: 빈 데모 폴더 설정 |
| NFR11.1 | AI-DLC 기록 형식 해석은 RecordReader 폴더 `src/server/record-reader/` 한 곳에만 둔다. 다른 모듈은 그 폴더의 입구 파일(`src/server/record-reader/index.ts`)이 내보내는 스냅샷 함수만 쓴다 (C9, C14) | 린트: ESLint `no-restricted-imports`로 `src/server/record-reader/` 밖에서 그 폴더의 입구 파일이 아닌 파일을 가져오면 오류. 기록 파일 이름(`aidlc-state.md`, `intents.json`, `audit/`)이 그 폴더 밖 코드에 나오는지는 코드 리뷰와 `grep` 검사로 확인 |

되돌리기: 문제가 생기면 직전 태그나 직전 `main` 커밋을 체크아웃해 같은 명령으로 다시 띄운다(team.md Deployment). U1은 저장하는 데이터가 없어 백업 대상이 없다.

## Assumptions & Open Questions

None.
