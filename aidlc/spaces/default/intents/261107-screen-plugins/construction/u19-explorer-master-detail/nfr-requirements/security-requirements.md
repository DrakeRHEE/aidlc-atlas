# 보안 요구사항 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `functional-design/`(BR119~BR122), `inception/requirements-analysis/requirements.md`(NFR2·NFR4·NFR5·NFR11), project.md Forbidden, `src/web/u7-demo/role.ts`(삭제 대상), `eslint.config.js`.
>
> 화면 전용 단위: 새 서버 표면 0(라우트·파일 읽기·응답 변경 없음). 기존 질의(`/intents?…&status=in-flight`) 재사용만 있다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.191 | 서버 표면 불변: `127.0.0.1`·Origin/Host 검사·CSP 불변. U19 커밋의 변경 파일에 `src/server/` 없음. 새 CSS는 기존 스타일시트에만(동적 `<style>`·`style` 조립 금지) | `git diff --name-only` 기록(코드 요약), 기존 보안 시험 통과 |
| NFR2.192 | 기록에서 온 글자(트리 이름, 패널의 이름·숫자·목록)는 React 글자 자식으로만 그린다. 패널 머리의 동적 이름도 글자 자식이다. 주소 질의 키는 지금 검증 경로(`parseScope`) 그대로 쓰고 선택자·HTML에 넣지 않는다 | ESLint `react/no-danger`(기존), 웹 시험(마크업 글자가 글자 그대로) |
| NFR2.193 | 저장 제거의 안전: `atlas.role`을 읽지도 쓰지도 않는다(코드 삭제). 남은 저장 값은 어떤 코드 경로에도 닿지 않는다 | 웹 시험(`atlas.role`을 심어 두고 앱 시작 — 첫 화면 불변·오류 없음, AC14.1.2) + 정적 검사 **단위 시험**(Vitest, ESLint 아님 — 검토 m2): **`src/` 아래 `.ts`·`.tsx` 원문에** 문자열 `'atlas.role'`과 심볼 `ROLE_STORAGE_KEY` 부재. `tests/`·문서는 범위 밖(AC14.1.2 시험 자체가 그 값을 심으므로) |
| NFR4.191 | 샘플 데이터 불변(새 샘플 값 없음). 시험 기대값은 기존 샘플 값 | 저장소 검사 시험 통과 |
| NFR5.191 | 조회 전용 + 저장 없음: 선택 상태는 주소 질의뿐(지금 그대로), 패널 상태(activeOwner·running)는 메모리 상태뿐 — `localStorage`·`sessionStorage`·쿠키에 새로 쓰지 않는다 | 웹 시험(선택·패널 동작 구간 `setItem` 증가 0) |
| NFR11.191 | 경계: 앱 틀 확장은 `src/web/app-shell/`에만, 탐색 코드는 `src/web/u1-walking-skeleton/`에만, 가이드 변경은 `src/web/u7-demo/`에만. web-u1·web-u7 상호 가져오기 금지, 앱 틀은 단위 이름을 모름(id는 불투명 문자열) | ESLint 경계 규칙(기존), 코드 검토 |

## Assumptions & Open Questions

- [assumption] `useSyncExternalStore` 공유 저장은 메모리 모듈 상태라 새 저장 표면이 아니다. 민감 값이 아닌 화면 선택 상태만 담는다.
