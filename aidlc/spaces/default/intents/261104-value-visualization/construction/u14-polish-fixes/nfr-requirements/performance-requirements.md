# 성능 요구사항 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/functional-design/{functional-spec.md, rules.md BR99.1~BR106.1, frontend-components.md 8절}`, `inception/requirements-analysis/requirements.md`(NFR1 대시보드 첫 표시 3초·화면 이동 1초, NFR10 진입 묶음), `inception/contract-design/contract-summary.md`(C29), `construction/u13-cost-report-charts/code-generation/code-summary.md`(진입 703,016B, 한도 709,610B), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`.
>
> 세부 NFR 번호는 U14 몫 x.51~x.60을 쓴다. U14는 화면 다듬기라 새 무거운 계산이 없다. 재는 것은 새 경로 하나, 화면 반응, 진입 묶음이다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.51 | `GET /intents/progress`: 인텐트 2,000개 스냅샷에서 key 50개 요청이 로컬 50ms(CI 100ms) 이하(예열 1회 뒤 5회 중앙값). 스냅샷의 단계 목록을 key마다 한 번 세기만 한다(캐시 없음 — 값이 작고 스냅샷마다 바뀜) | node 규모 시험 |
| NFR1.52 | 화면 반응: [⚙ 설정] 메뉴 열기 100ms, 필터 칸 펼침·접힘 100ms, 인텐트 목록 쪽 바꿈 뒤 진행률 칸까지 1초(지난 화면 이동 1초 안). 문서 제목은 라우트가 바뀐 같은 그리기 안에서, 상세 이름은 응답이 온 다음 그리기에서 바뀐다 | 끝-끝 시험(`performance.now()`, CI 두 배) |
| NFR1.53 | 상대 시간: 앱 하나에 1분 틱 하나(칸마다 타이머 없음). 피드 200줄 + 목록 50줄에서 틱 한 번의 다시 그리기가 50ms 이하 | 화면 시험(가짜 시계, 렌더 시간 기록) |
| NFR1.54 | 스켈레톤: 응답이 오면 같은 자리 크기로 바뀌어 자리 튐이 없다(카드 높이 같음). 움직임은 CSS만(스크립트 타이머 없음), 움직임 줄이기면 멈춤 | 화면 시험(크기 비교), 끝-끝 axe |
| NFR1.55 | 첫 화면(샘플 모드 대시보드, `npm run serve`): 지난 대시보드 첫 표시 3초 그대로, 콘솔 오류 0건(BR99.3) | 끝-끝 시험 |
| NFR10.51 | 진입 묶음: U14 증가분 상한 5,000B gzip(U13 뒤 703,016B 기준, 한도 `ENTRY_GZIP_LIMIT` 709,610B 그대로). 넘으면 RelativeTime 툴팁·FilterSection을 화면 지연 묶음으로(어림 0.5~1KB 줄어듦), 새 문구를 화면 묶음 쪽 등록으로(어림 1~1.5KB — U13에서 문구를 옮겨 1.2KB 줄인 것과 같은 방식) 옮긴다. 남는 여유(한도 대비 약 1.6KB)는 다음 인텐트 몫. 파비콘은 별도 파일(묶음에 넣지 않음, 해시 이름) | `npm run verify` 묶음 검사, 코드 요약에 U14 증가분과 남은 여유 기록 |

## Assumptions & Open Questions

- [assumption] 진행률 경로는 지난 `/cost/intents`와 같은 일괄 방식이고 셈이 단계 목록 길이(인텐트당 수십 줄)에 비례하므로 50개에 50ms는 넉넉한 어림이다. 코드 생성 첫 측정에서 확인한다.
- [assumption] 진입 증가 어림은 2~4KB다(앱 틀 제목·틱·설정 메뉴, 공용 카드·상대 시간 부품, 스켈레톤·아바타 CSS, 새 문구 ko·en). Cloudscape `button-dropdown`·`expandable-section`은 이미 진입에 있다.
