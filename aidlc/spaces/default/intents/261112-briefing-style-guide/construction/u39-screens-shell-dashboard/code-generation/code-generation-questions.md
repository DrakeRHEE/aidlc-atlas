# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u39-screens-shell-dashboard?

- Builds: 상단 표시줄과 대시보드를 스타일 가이드대로 바꾼다.
- **상단 표시줄:** 1024px 미만이면 접히고 900px 이상에서는 늘 한 줄이다. 좁은 모양에서는 데이터 모드 스위치와 "읽지 못한 기록"이 설정 메뉴로 들어가고, [설정]에 개수 배지가 붙는다. 한 단위가 항목을 여럿 등록할 수 있다(`topBarItems`).
- **샘플 안내:** 꽉 찬 파란 줄이 없어진다. "샘플" 옆 정보 단추가 Popover로 안내를 열고, 처음 한 번만 본문 맨 위에 닫을 수 있는 `Alert`가 보인다. 닫은 기록은 localStorage에 둔다.
- **대시보드:** 순서가 리드 → 히어로 → 자세한 숫자(접힘) → [최근 의사결정 8 | 감사 가능성 4] → [조직 목록 8 | 절감 추정 4]가 된다.
- **대시보드 세부:** 요약 줄을 없애고 "조직 탐색 →"을 조직 목록 머리로 옮긴다. 히어로 제목을 시각 숨김으로 하고 "표로 보기"를 `TableViewToggle`로 바꾼다. 최근 의사결정은 SG-38 줄 구조다. 절감 금액은 metric 크기와 엷은 배지다. 시연 장면 1은 조직 목록을 강조한다. README도 고친다.
- Already changed before you approved (7 files): README.md, playwright-report/index.html, scripts/check-bundle.d.mts, test-results/u8-reports-analytics-repor-46d07-nt-outside-AC5-3-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.pdf, test-results/u8-reports-analytics-repor-46d07-nt-outside-AC5-3-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.png, test-results/u8-reports-analytics-repor-4dce4-hin-300-ms-AC5-3-1-AC5-3-2--chromium/atlas-summary-2026-10-01_2026-10-31.md, test-results/u8-reports-analytics-repor-b8f2e--afterwards-BR63-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.png.

Full plan: aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u39-screens-shell-dashboard/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u39-screens-shell-dashboard/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:04a8b30992da798d9e1d7ae37fa648e5d72a2f065dc9ec2e6acae8265cb8b9c3
[Planned Source]: bb84fc7efdc17c6e5db73d610e7ea7180673c1cc87236ad334e128c17ac134b1

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
