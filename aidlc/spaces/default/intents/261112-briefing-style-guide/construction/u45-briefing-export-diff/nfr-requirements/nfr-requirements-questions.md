# NFR 요구 질문 — U45 u45-briefing-export-diff

> 입력:
> - 이 단위 기능 설계 `functional-design/{functional-spec,rules,entities}.md`(BR451~BR454, 검토 반영판)
> - `inception/requirements-analysis/requirements.md` NFR1~NFR12
> - U44 뒤 실측(Node 22·24)
>   - 진입 704,973B, 도구 한도 709,610B까지 4,637B
>   - `briefing` 경로(특이점 청크 포함) 15,345B / 16,384B, 남은 1,039B
> - 처음 몫 표: U45 진입 몫 0. U45가 마지막 단위다.
> - 기능 설계 7절 어림
>   - 진입 +250~450B: 자리 문, 등록·SLOT_OWNERS 줄, `SummaryTab` 자리·콜백, Markdown 절 붙이기, web-u8 문구 한 쌍
>   - `briefing` 경로 +1.15~1.65KB: 보고 절 +500~700, 카드 차이 표시 +400~600, 문구 +250~350
> - 팀 관행: 넘치면 지연 청크로 나누고 한도는 올리지 않는다(올리려면 요청자 승인). 진입 몫은 CI 숫자로 정한다.

## Q1. U45의 진입 묶음 몫을 얼마로 잡을까요?

A. (추천) +500B(판정선 = 코드 생성 첫 실측 + 500B)
   - 추천 이유: 어림 위쪽 끝(450B)보다 조금 넉넉하다. U43은 실측이 어림의 1.6배였다. U45가 마지막 단위이고 도구 한도까지 4,637B가 남아 다른 단위 몫을 빼앗지 않는다. 넘으면 그때도 멈추고 묻는다.
B. +300B(U44와 같음)
   - 어림 위쪽이면 넘어 코드 생성에서 멈출 수 있다.
X. Other (please specify)

[Answer]: A

## Q2. `briefing` 경로가 넘칠 것에 어떻게 대비할까요?

어림 +1.15~1.65KB가 남은 1,039B를 넘을 가능성이 크다.

A. (추천) 보고 절을 새 지연 청크 `briefing-report`로 처음부터 뗀다
   - 보고 절은 자기 조회를 앱 셸의 `useResource`로 한다. U44 `use-briefing.ts`를 가져오지 않으므로 이 청크의 경로에 `briefing` 청크가 들지 않는다. generating일 때 1초 다시 조회도 이 청크 안에서 한다.
   - 새 청크의 한도는 4,096B다(`briefing-settings`·`glossary` 선례). `vite.config.ts` 그룹 하나와 `check-bundle.mjs` 줄을 더한다.
   - `briefing` 경로에는 카드 차이 표시(+400~700B)만 남아 16,384B 안이다(어림 15.7~16.0KB).
   - 추천 이유: 팀 관행('넘치면 지연 청크로 나누고 한도는 올리지 않는다')을 그대로 따른다. 보고 화면은 브리핑 카드 전체 청크(15KB)를 받지 않아도 된다.
B. 다 `briefing` 청크에 두고 한도를 16,384B에서 20,480B로 올린다
   - 가장 단순하지만 팀 관행과 어긋난다(요청자 승인이 필요한 한도 변경).
C. 지금은 정하지 않고, 코드 생성에서 넘치면 멈추고 묻는다
   - 거의 확실히 한 번 멈춘다.
X. Other (please specify)

[Answer]: A
