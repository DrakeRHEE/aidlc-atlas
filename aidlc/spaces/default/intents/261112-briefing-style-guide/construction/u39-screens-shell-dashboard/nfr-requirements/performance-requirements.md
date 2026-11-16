# 성능·묶음 요구 — U39 u39-screens-shell-dashboard

> 입력: `construction/u39-screens-shell-dashboard/functional-design/functional-spec.md`(가정의 진입 목록, 5·6절), `rules.md`(BR391~BR396), `inception/requirements-analysis/requirements.md`(NFR1, NFR8), 확정 팀 관행(Testing Posture — 진입 몫은 CI 숫자, 로컬 Node 26 + 약 600B, 여유 1,000B 미만이면 Node 22로 다시 잼, 시간 한도는 올리지 않음), U33 뒤 실측(Node 22 진입 705,405B, 한도 709,610B, 여유 4,205B, `value-insights` 30,720B 한도), `scripts/check-bundle.mjs`, `vite.config.ts`(등록 파일은 모두 진입, eager glob).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.391 | 기존 화면 시간 한도가 그대로다. 대시보드 첫 표시 3초(CI ×2), 화면 이동 1초, perf 9파일이 대상이다. 상단 표시줄의 폭 판단은 경계(1024px)를 넘을 때만 다시 그린다. 창 크기를 바꾸는 동안 프레임마다 다시 그리지 않는다(matchMedia change 이벤트만 씀). | 기존 perf·e2e 시간 시험 녹색. 화면 시험(창 폭이 경계 안에서 바뀌면 다시 그리기 0회, 경계를 넘으면 1회) |
| NFR8.391 | 진입 묶음은 CI(Node 22·24) 숫자로 709,610B 이하다. **이 단위의 진입 몫 목표는 +1,400B 이하다.** 진입에 드는 것은 functional-spec.md 가정의 "느는 것"이다. Popover·Grid·Alert·ExpandableSection·ButtonDropdown은 이미 진입에 있다(검토가 지금 `dist/web` 매니페스트와 진입 CSS·JS로 확인함, Popover는 U3 `Evidence`, Grid는 U4 `IntentDetailPage`). `TableViewToggle`은 아직 어디서도 쓰지 않아 진입에 없다. 어림은 +1,100~1,450B다(`TableViewToggle` 첫 사용 약 400B, 좁은 메뉴·배지 약 350B, inline Alert·닫은 기록 약 250B, 폭 훅·`topBarItems` 약 200B, 새 문구 7쌍 약 250B, 최근 의사결정 줄·Grid 칸 약 150B, 요약 줄과 그 문구·쓰지 않는 CSS 삭제 약 −250B). 지금 여유는 4,205B다. | 고치기 전과 후에 `npm run build` + check-bundle(Node 26·22). 판정은 Node 22 숫자다. 전/후 바이트를 코드 요약에 적는다 |
| NFR8.392 | 진입이 +1,400B를 넘으면 한도를 바꾸지 않고 줄인다. 실제로 바이트가 나오는 수단은 하나다. 히어로의 주별 표 본문(`WeeksTable`과 그 열 정의)을 표로 보기를 처음 누를 때 받는 지연 청크로 뺀다(기대 −300~500B, check-bundle에 경로 줄과 한도를 더함). 그 밖의 정리는 수십 바이트 수준이다. 지우는 CSS 합계 실측과 겹치는 좁은 모양 CSS 하나로 모으기가 여기에 든다. 그 뒤 +1,800B 이하면 진행하고 이유를 적는다. 넘으면 멈추고 묻는다. | 같은 측정(Node 22) |
| NFR8.394 | 뒤 단위의 몫을 남긴다. U39가 목표(+1,400B)를 쓰면 여유는 약 2,800B다. 이 몫을 아래처럼 나눠 쓴다고 본다. U36 +400(동의·미리보기 모달은 지연 청크 권장), U40 +500, U41 +400, U42 +500, U43 +400, U44 +300, U45 +200이고, 합은 2,700B다. U34·U35는 서버 단위라 진입을 쓰지 않는다. 멈춤 띠 +1,800B는 이 표에서 남는 약 100B와 U39 목표를 넘는 400B를 더한 값이다. 이 표는 각 단위의 NFR 요구가 실측으로 다시 정하는 출발점이다. | 코드 요약에 U39 실측과 남는 여유를 적는다 |
| NFR8.393 | 지연 청크는 한도 안이다. `value-insights`(절감 카드 변경, 30,720B), `anomalies`(16,384B), `briefing`(16,384B), `delta-chip`(4,096B)이 대상이다. 새 청크를 만들면(NFR8.392의 주별 표) check-bundle에 경로 줄과 한도를 더한다. | check-bundle 청크 경로 줄 |

## 메모

- 측정은 Node 22로 한다(팀 관행). 로컬 Node 26 숫자에 약 600B를 더한 값은 근삿값이다.
- 이 단위는 화면 코드만 바꾼다. 서버 시간 요구(NFR1의 서버 쪽)는 걸리지 않는다.
- 첫 측정은 코드 생성 첫 단계에서 한다. 폭 훅, `topBarItems`, 빈 inline 알림 자리만 넣고 진입 차이를 잰다. 그러면 나머지 몫을 미리 안다.
