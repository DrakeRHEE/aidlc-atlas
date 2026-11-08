# 보안 설계 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-requirements/security-requirements.md`(NFR2.201~NFR11.201), `functional-design/rules.md`(BR123.1).

## 1. 경로 술어의 위치와 모양 (NFR2.201 — 검토 m2 반영)

- `src/server/u9-traceability/trace-state.ts`가 **둘 다** 갖는다:
  - `isCodeGenTraceabilityPath(relativePath)` — **unit 인자 없이** `construction/<한 마디>/code-generation/traceability.json` 꼴만 판정한다(단위 이름은 경로에서 읽히는 한 마디; 호출자가 미리 알 필요 없음 — 검토 m4). 문자열 비교만; 정규화·실행·경로 조립 없음.
  - `decideTraceState(input)` — none → not-yet → traced 순서 평가.
- 적대 입력 시험(같은 파일의 95% 소유 시험): 비슷한 접두 경로(`code-generation2/`), 상대 경로 조각(`../`), 대소문자 차이, 빈 단위 마디(`construction//…`), 깊이가 다른 경로(`construction/a/b/code-generation/…`), 역슬래시 경로, 절대 경로, 끝 슬래시, 빈 문자열 — 전부 false. (실제 입력은 `listTrace`의 `posix.join` 경로뿐이라 방어적 확장이다.)

## 2. 응답·화면 (NFR2.202)

- 대기 문구는 i18n 사전 값 ko·en. 기록 글자는 React 글자 자식만(기존 규칙). traceState는 파생 enum이라 원문 노출 없음.

## 3. 경계 (NFR11.201)

- `chain/**` 무변경 — 확인은 **이 단위 시작 시점의 HEAD**(코드 생성 계획이 기록) 기준 `git diff --stat <그 HEAD> -- src/server/u9-traceability/chain` 비어 있음 + 그 사이 chain/을 건드린 다른 커밋이 없음을 `git log` 한 줄로 함께 기록(검토 m5). ESLint 경계 규칙 기존 그대로.

## Assumptions & Open Questions

- NFR4.201(샘플 불변)·NFR5.201(조회 전용·storage 0)의 확인 시험 구성은 `logical-components.md` 시험 구성 절에 있다(검토 m6 포인터).
