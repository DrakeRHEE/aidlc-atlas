# 관측 요구 — U6 거버넌스

> 입력: `inception/requirements-analysis/requirements.md`(NFR6), `construction/u6-governance/functional-design/rules.md`(BR44.2, BR46.2), U1~U5 `observability-requirements.md`(그대로 유효), `security-requirements.md`(NFR2.36).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.54 | 카탈로그 쓰기마다 info 한 줄 `catalog-saved`(모드, 동작 create·update·delete·reset, 항목 수, 결과 코드, 걸린 시간만 — 이름·내용 없음). 거절(400·409·403)도 같은 줄에 결과 코드로 | 시험: 로그 줄 형식, 내용 없음 |
| NFR6.55 | 적용 현황 만들기가 500ms를 넘으면 warn 한 줄 `plugin-status-slow`(프로젝트 수, 항목 수, 칸 줄 수, 확인 불가 줄 수, 걸린 시간만). 그보다 빠르면 debug `plugin-status-built` | 시험 |
| NFR6.56 | 응답 meta에 `droppedEntries`(카탈로그), 확인 불가 줄 수(이유별)를 보인다. 화면은 0보다 크면 표 위에 한 줄('읽지 못한 항목 n건', '확인 불가 n칸: 하니스 폴더 없음 a · 설정 파일을 읽을 수 없음 b · 아직 읽지 않는 하니스 c') | 통합 시험 + 화면 시험 |

## Assumptions & Open Questions

None.
