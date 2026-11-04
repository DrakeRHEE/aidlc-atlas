# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u3-hierarchy-people?

- Builds: 조직 → 프로젝트 → 팀 → 인텐트 계층 완성(자동 매핑·미분류·관리자 지정·repos.json 묶음), 사람 연결(매핑표 → 최초 Git 작성자 → 미확인, 봇, 근거, 묶기 제안, 데모 매핑표), 대시보드·프로젝트/팀 상세·인텐트 거르기·상단 검색·사람 화면·조직 지정 화면, 숫자 자리와 C11 조회 창구
- Touches: 새로 `src/server/u3-hierarchy-people/**`, `src/server/record-reader/repos-json.ts`, `src/web/u3-hierarchy-people/**`, `src/shared/contracts/people.ts`, `demo/people-mapping.json`, `tests/u3-...
- Tests: Vitest 단위·통합 약 120개(구성 요소 20개 × 3~8개, 합성 스냅샷 성능·메모리·개인 정보 로그 시험 포함) + Playwright 끝-끝 8개, U1·U2 시험 202개는 경로·필드 이름만 바꿔 그대로 통과
- Already changed before you approved: scripts/make-demo-audit.d.mts.

Full plan: aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:e366e3601417fdeb8fae4a8c99b5bae2d0c9eda57b07441eceb8b700858b211d
[Planned Source]: f57e5853d99e8afad1296968fbac3933848a0247299b856e0e1ae011f2932260

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
