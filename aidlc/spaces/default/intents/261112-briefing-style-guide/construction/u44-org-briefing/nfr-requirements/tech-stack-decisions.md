# 기술 선택 — U44 u44-org-briefing

> 입력: 이 단위 기능 설계, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, team.md Code Style(실행 의존은 허락한 것만)

## 1. 새 의존: 없음 (NFR7.441)

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR7.441 | 새 실행·개발 의존이 없다. 조직 범위는 지금 쓰는 것으로 만든다. 서버는 Fastify 경로·브리핑 서비스·U35 Bedrock 클라이언트(`@aws-sdk/client-bedrock-runtime`), 웹은 React·Cloudscape(`Container`, `Header`, `Button`, `Link`)와 visual-kit `TintedBadge`다. | `package.json`·`package-lock.json` 차이 0줄 |

## 2. 쓰는 기존 구성

- 사실 묶음 만들기(`fact-pack.ts`), 가명(`privacy.ts`), 숫자 검증(`verify.ts`·`numbers.ts`)은 그대로 쓴다. 조직 층과 라벨 가리기만 더한다.
- 스페이스 상황은 U43 `space-status.ts`의 계산을 특이점 문 메서드로 다시 쓴다. 새 계산 코드를 만들지 않는다.
- 웹 조회는 U30 `useResource`를 쓰는 `use-briefing.ts`를 넓힌다. 새 조회 훅은 없다.
- 지연 청크는 기존 `briefing`이다. 새 청크와 `vite.config.ts` 그룹은 없다(NFR8.442).
