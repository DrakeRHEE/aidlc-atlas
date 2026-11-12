# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u30-shared-helpers?

- Builds: 서버 재시도 헬퍼 `withStableSnapshot`과 화면 요청 훅 `useResource`, 지연 자리 부품 `LazyPlace`. 서버 9개 파일 19곳의 재시도 루프와 화면 6개 파일(쌍둥이 두 쌍)을 이 셋으로 옮긴다. 동작·응답 모양·문구는 그대로다. (BR301~BR305, US8.1)
- Touches: `src/server/snapshot/`(새 `stable.ts`, `index.ts` 다시 내보내기), 서버 9개 파일(u3 캐시·u4·u5·u6·u7·u8·u8 value-metrics·u9·u10의 `index.ts`/`cache.ts`), `src/web/app-shell/`(새 `use-resource.ts`·`LazyPlac...
- Tests: 새 단위·통합 약 30개(서버 헬퍼 ~9, 가져오기 정적 시험 ~3, useResource ~12, LazyPlace ~6). 기존 시험 24개 파일은 단언 수를 그대로 두고 녹색이어야 한다. e2e는 새로 만들지 않고 기존 161개(비용·보고 차트, 숫자 자리 포함)로 확인한다.

Full plan: aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:35e71bb5fcf5e8e16ee585d809e323be7bb997f49e4e882df0cbf9dd9d129b4b
[Planned Source]: 6e0fc33468629e50fc183344b8cfa3738ea3a9e5f5cad9fa3ea810a10bfe35e6

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
