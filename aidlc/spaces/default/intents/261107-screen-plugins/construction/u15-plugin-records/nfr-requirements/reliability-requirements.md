# 신뢰성 요구사항 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `functional-design/`(BR108.3·BR109.1·BR110.2~BR110.4·BR111), `inception/requirements-analysis/requirements.md`(NFR6 깨진 파일만 빠짐), `inception/contract-design/contract-summary.md`(C30 실패 규칙).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.151 | 파일 하나가 깨지면 그 파일만 빠진다. 매니페스트는 그 플러그인만, 도장은 그 도장만, 그래프는 그 하니스의 노드만, frontmatter는 그 단계·오버레이만 빠진다. 스냅샷 만들기와 다른 출처 읽기는 멈추지 않는다 | 읽기 시험(깨진 파일 종류마다 하나 + 나머지가 보임) |
| NFR6.152 | 폴더를 나열하지 못하면 그 출처만 `failed`이고 `issues`에 `folder-unreadable` 하나가 생긴다. 다음 다시 읽기에서 폴더가 다시 보이면 `ok`로 돌아온다 | 읽기 시험(폴더 지우기 → 되살리기) |
| NFR6.153 | 읽기 문제는 파일마다 한 번만 센다. 계산식: `unreadableLines` = (스냅샷 `issues` 중 `UNREADABLE_REASONS`에 든 것) + (플러그인 폴더 출처·`.claude` 하니스 세 파일에서 온 `unsafe-path` 수). `pluginFolders[].issues`와 `pluginRecordIssues`는 같은 문제의 다른 보기라 따로 더하지 않는다. 폴더를 나열하지 못한 경우(`folder-unreadable`)는 출처 실패(`failedSources`)로만 세고 이 수에 넣지 않는다. `harness.json`은 지금 읽기 하나만 쓰고 새 문제를 더하지 않는다 | 읽기 시험: 파일 종류마다(`plugin.json`, frontmatter, 합성 도장, 그래프, `harness.json`, 루트 밖 링크) 문제 하나 → `unreadableLines` 정확히 +1, 스냅샷 `issues`의 플러그인 문제 수 = `pluginFolders[].issues` + `pluginRecordIssues` 수, 폴더 없음 → `unreadableLines` +0·`failedSources` +1 |
| NFR6.154 | 다시 읽기가 실패하면 지금 규칙대로 직전 스냅샷을 유지한다. U15의 새 읽기가 던지는 예상 밖 오류도 그 출처의 실패로 바뀌어야 하고 프로세스를 멈추지 않는다 | 읽기 시험(던지는 fs 대역) |
| NFR7.151 | 호환: 지금 스냅샷·출처·하니스 기록의 필드 이름·뜻·값은 그대로다. 새 필드는 더하기만 한다. U15가 더한 샘플 때문에 바뀐 지난 기대값은 값만 고치고 단언 수를 줄이지 않는다(BR114.5). `src/shared/contracts/common.ts`의 "스냅샷 다시 읽기는 U9 이유를 내지 않는다" 주석은 이제 틀리므로 고치고, 그것을 단언한 지난 시험이 있으면 값만 고친다 | 지난 시험 전체 통과, 바꾼 기대값 목록을 코드 요약에 남김 |

## Assumptions & Open Questions

- [assumption] 가용성 목표(SLA)는 로컬 단일 사용자 앱이라 두지 않는다(지난 인텐트와 같음).
