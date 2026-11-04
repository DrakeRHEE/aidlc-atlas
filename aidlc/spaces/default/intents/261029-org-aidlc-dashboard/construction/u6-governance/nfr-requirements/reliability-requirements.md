# 신뢰성 요구 — U6 거버넌스

> 입력: `inception/requirements-analysis/requirements.md`(NFR3, NFR6~NFR11), `construction/u6-governance/functional-design/rules.md`(BR44~BR53), U1~U5 `reliability-requirements.md`(그대로 유효).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.48 | 동시 저장: 카탈로그 구역마다 프로세스 안 잠금으로 읽기-비교-쓰기를 한 번에 하나씩. 같은 baseUpdatedAt으로 동시에 온 둘 중 하나만 성공하고 다른 하나는 409 stale-catalog. 모드 전환 중이면 409 mode-switching (BR44.3) | 시험: 동시 요청 둘, 모드 전환 중 저장 |
| NFR6.49 | 깨진·손으로 고친 카탈로그 파일, 깨진 데모 카탈로그에도 앱이 뜨고 화면이 멈추지 않는다. 깨진 파일은 빈 카탈로그 + 읽지 못한 기록 1, 맞지 않는 항목은 빼고 수를 센다(meta.droppedEntries) (BR44.2) | 시험: 각 경우 |
| NFR6.50 | 적용 상태·버전·문서 판정은 같은 스냅샷·카탈로그에 같은 결과다(대표 클론 선택이 출처 종류 → sourceId 순으로 고정, BR46.0) | 단위 시험: 출처 순서를 섞어도 같은 결과 |
| NFR6.51 | 적용 현황·버전·문서 캐시는 snapshotId, 카탈로그 updatedAt, 데이터 모드 중 하나가 바뀌면 다음 요청에서 다시 만든다. 카탈로그 저장 직후 다음 `/plugin-status`에 새 열이 보인다 | 시험: 저장 → 다음 요청 반영, 스냅샷 바꿔 끼우기 |
| NFR6.52 | 실제 기록 형식의 고정 시험 입력(임시 워크스페이스: settings.json의 true·false·배열·글자 모양, 깨진 JSON, harness.json, installed_plugins.json 있음·없음, 표식 이력, 클론 둘, 다른 하니스, 문서 색인의 연결·삭제 표시)으로 규칙을 검증한다. 값은 지어낸 것이다 | 시험 |
| NFR6.53 | 기록 읽기 넓히기(BR52.1: disabledPlugins, enabledPlugins 모양 오류 ReadIssue)와 C10 `catalog-demo` 구역 추가 뒤에도 U2 시험이 그대로 통과한다(더하기만). C11 `listProjects()` 추가 뒤에도 U3 시험이 그대로 통과한다 | U2·U3 시험 |
| NFR8.6 | 버전 추정의 시각 비교와 문서 마지막 동기화는 UTC로 계산하고 화면은 이 컴퓨터 시간대로 보인다 | 시험: `TZ` 두 가지에서 같은 추정, 다른 표시 |
| NFR10.8 | 빈 상태는 오류와 다르게 글로 알린다. U6 몫: '카탈로그에 등록된 플러그인이 없습니다', '이 스페이스에는 등록된 사내 문서가 없습니다', '이 인텐트에 연결된 문서가 없습니다', '버전 정보 없음', '플러그인 확인 불가', '불러오지 못함'(칸 하나만) | 화면 시험 |
| NFR11.8 | 적용 상태·버전·문서 해석은 `src/server/u6-governance/`에만, 기록 형식 해석 넓히기는 `src/server/record-reader/` 안에만(U1 NFR11.1). 다른 단위는 C7 API나 U6 입구(`index.ts`)로만 받는다 | 린트(`no-restricted-imports`) + 리뷰 |
| NFR9.13 | 전체 줄 커버리지 80% 이상 유지. 판정 폴더 `src/server/u6-governance/rules/`는 줄 커버리지 95% 이상(상태 판정이 사실 표시라 이 단위의 경로 목표) | `vitest` 커버리지 |
| NFR7.14 | 상태 표시는 아이콘 + 글자(색만으로 구분하지 않음), 확인 불가 이유는 키보드로 펼침, 카탈로그 폼은 칸마다 라벨·오류 문구 연결(`aria-describedby`), 삭제 확인 대화상자는 포커스를 가두고 Esc·[취소]로 닫히면 포커스가 [삭제] 버튼으로 돌아온다. 라이트·다크 axe 심각·중대 0 | 끝-끝 시험 + 화면 시험 |
| NFR7.15 | U6 문구는 ko·en 모두 채운다. 카탈로그 내용·문서 제목·플러그인 ID는 번역하지 않는다 | 시험: en 묶음 빠진 키 0 |

## Assumptions & Open Questions

None.
