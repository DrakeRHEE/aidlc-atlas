# 기술 선택 — U33 u33-briefing-thread

> 입력: `construction/u33-briefing-thread/functional-design/{functional-spec,rules,entities,frontend-components}.md`, `inception/requirements-analysis/requirements.md`(NFR3, NFR4, NFR5, NFR7, NFR9, NFR10, NFR11, NFR12), `inception/domain-design/decisions.md`(ADR-003), 코드 지식 기반 `technology-stack.md`, 확정 팀 관행(Code Style, Testing Posture), `vitest.config.ts`(PATH_TARGETS 62, perf 8파일), `eslint.config.js`(경계 메시지 50).

## 1. 선택

| 대상 | 선택 | 이유 |
|---|---|---|
| 해시 | Node `crypto` SHA-256, 키 정렬 JSON | 새 의존 없음, 지금 특이점 id와 같은 방식 |
| 모델 포트 | TypeScript 인터페이스 + 가짜 두 개(시험용·e2e용) | 실제 클라이언트는 U35. 포트가 있어 시험이 바깥을 부르지 않음 |
| 캐시 파일 | app-settings의 새 저장소(U31 `read-cache.ts`와 같은 원자 쓰기·검사 방식) | 쓰기 경계(NFR5.2)를 따름 |
| 화면 | Cloudscape 부품 + U38 배지 + U30 `useResource`·`LazyPlace` | 새 부품·라이브러리 없음 |
| 숫자 뽑기 | 손으로 쓴 정규식·작은 표(한글·영어 수사) | 새 의존 없음, 순수 파일 |

## 2. 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR7.331 | 새 실행 의존은 없다. Bedrock 클라이언트는 U35가 하나만 들인다. | `package.json` diff 없음 |
| NFR11.331 | 브리핑 서버 코드는 `src/server/u11-briefing/briefing/`, 화면 코드는 `src/web/u11-briefing/`에 둔다. 기록 해석은 하지 않고 기존 서비스의 값만 쓴다. 캐시 파일 입출력은 app-settings에 둔다. 사실 묶음·검증·숫자 뽑기 파일은 fs·네트워크·시계를 가져오지 않는다(ESLint 순수 블록). Bedrock 가져오기 경계를 미리 둔다(NFR2.338). | ESLint 경계 시험 |
| NFR9.331 | 줄 커버리지 80%, PATH_TARGETS 95%. 새 순수 파일(사실 묶음, 응답 검증, 숫자 뽑기)은 경로 목표 95% 이상이고 이 단위가 소유한다(62 → 65). 변경(2026-11-15, NFR Design 검토): 키·캐시 형식 두 파일도 더해 62 → 67이다(nfr-design/logical-components.md 3절). 이 단위가 고치는 공유 경로(U32 `anomalies/service.ts`의 기준 시각 인자 등)는 소유 단위 실행에서 95%를 지킨다. | `npx vitest run --coverage tests/u33-briefing-thread`, 소유 단위 한정 실행 |
| NFR9.332 | 시험은 바깥 모델을 부르지 않는다. 서버 시험은 가짜 포트, e2e는 시험 전용 환경 변수의 e2e용 가짜다. 시간 시험은 perf 프로젝트에 한 파일 더한다(8 → 9). 이 단위의 새 시험이 CI verify를 1분 넘게 늘리지 않는다(비교는 Vitest Duration과 e2e 시간, U31 푸시 기준). | `npm run verify`, CI 시간 |
| NFR5.331 | 응답 모양은 더하기만 한다. 새 경로 둘(C50·C52)이 생기고, U32 `AnomalyService`에 선택 인자(기준 시각) 하나가 더해진다. 기존 특이점 응답은 그대로다. | 기존 시험 녹색 |
| NFR4.331 | 새 문구(frontend-components.md 5절)는 모두 ko·en이고 u11-briefing 접두사를 따른다. 브리핑 글은 화면 언어로 만든다. | 문구 쌍 시험, 서버 시험(lang) |
| NFR3.331 | 카드의 모든 상태에서 axe 위반이 등급과 상관없이 0건이다(라이트·다크). 판정은 글자로 전한다. [근거] 펼침은 키보드로 쓸 수 있고 `aria-expanded`가 있다. 진행 표시는 이름이 있다. | e2e(샘플 + 시험 전용 설정), 화면 시험 |
| NFR12.331 | 새 화면 코드는 U37 토큰만 쓰고 새 색·간격 값이 없다(정적 스타일 시험 0건). | U37 정적 시험 |

## 3. 해당 없음

| 요구 | 이유 |
|---|---|
| NFR10 비용 통제 | U33은 가짜만 부른다. 토큰·횟수 상한과 추정 비용은 U35·U36 |
