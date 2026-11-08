# 비기능 요구사항 질문 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력:
> - 이 단위의 `functional-design/`(BR131~BR133 — 확산 줄 두 분기, 기간 400, 사이드바 경계 1600, 표 안 스크롤, 콘솔 오류 0건)
> - `inception/requirements-analysis/requirements.md`(NFR1~NFR11)
> - 지난 U8 규모 시험(`tests/u8-reports-analytics/server/scale.test.ts` — 2,000 인텐트에서 분석 종류마다 cold 1초·warm 100ms, 선형 증가 2.5배 이내)
> - 실측: 진입 묶음 702,963B(한도 709,610B, 여유 6,647B — U17 뒤)
> - 지금 코드: `GovernanceDoor`, `ANALYTICS_KINDS`, `ShellLayout`의 `navigationOpen`, Cloudscape `Table`, `tests/e2e/u14-polish-fixes/polish.spec.ts`
>
> 묻지 않고 정해 두는 것(앞 단계·지난 값 그대로):
> - 확산 계산 입력은 U16의 C34 요약이라 새 판정도 새 파일 읽기도 없다 — 지난 U8 규모 한도(cold 1초·warm 100ms)를 그대로 쓴다.
> - 기간 처리·사이드바 경계(1600)·표 안 스크롤·퍼센트 표시·조직 이름 대체값은 FD가 확정.
> - 콘솔 **오류** 0건이 기준이고 경고는 기록만(Q3 A). 확인은 실제 브라우저(`channel: 'chromium'`).
> - axe 등급 무관 0건 라이트·다크(team.md), 새 문구 ko·en.

## Questions

없음. 새 한도·수치가 없고 바뀌는 것은 전부 지난 값·계약·설계가 확정했다. 설계로 넘길 열린 항목만 아래에 적어 둔다(질문이 아니라 이월).

## NFR 설계로 넘기는 열린 항목

1. 새 탭 본문을 지연 묶음으로 둘지(진입 여유 6,647B) — NFR10.211.
2. 설정 메뉴가 "마지막 읽기"를 담는 Cloudscape 모양(비활성 항목 vs 항목 설명 vs 묶음 제목)과 axe 0건 — NFR3.212.
3. 확산 계산 파일의 경로별 95% 소유를 넣을지 — NFR9.212.
4. 사이드바 초기값 폭 판정 방법(마운트 때 `matchMedia` 1회)의 시험 방법 — NFR6.212.

## Assumptions & Open Questions

- [assumption] 사이드바 접힘은 화면 안 상태라 서버 비용이 없다(새 성능 목표 없음).
