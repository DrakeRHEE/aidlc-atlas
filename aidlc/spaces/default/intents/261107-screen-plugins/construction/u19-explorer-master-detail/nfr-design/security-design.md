# 보안 설계 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-requirements/security-requirements.md`(NFR2.191~NFR11.191), `functional-design/`(BR119~BR122), `src/web/u1-walking-skeleton/scope.ts`(parseScope), `eslint.config.js`.

## 1. 서버 표면 불변 (NFR2.191)

- `src/server/` 무변경 — 커밋 전 `git diff --name-only` 확인을 코드 요약에 기록(U18과 같은 절차). 진행 중 수 질의도 기존 파라미터(`status`·`page`)만 쓴다(performance-design 3절).
- 새 CSS는 기존 스타일시트(`u1` 화면 CSS 또는 `visual-kit.css`)에만 — `style` 속성 동적 조립·`<style>` 삽입 금지(CSP 불변).

## 1b. 샘플 데이터 (NFR4.191)

- 새 샘플 값 없음(demo/ 무변경). 시험 기대값은 기존 샘플 값 그대로, 저장소 검사 시험 통과.

## 2. 입력·출력 취급 (NFR2.192)

- 주소 질의 키는 지금 `parseScope` 검증 경로 그대로. 키는 데이터 조회의 키로만 쓰고 선택자·HTML 문자열에 넣지 않는다. 없는 키는 not-found 분기(글자 한 줄)다.
- 트리 이름·패널 이름·숫자·목록은 React 글자 자식만(`react/no-danger` 기존 규칙). 패널 머리의 동적 이름도 글자 자식으로 조립한다(HTML 조립 없음).

## 3. 역할 제거의 안전 (NFR2.193, BR122)

- 삭제 목록: `RoleSelect.tsx`, `role.ts`(ROLE_STORAGE_KEY 포함), `shared/contracts/demo.ts`의 `RoleId`·`ROLE_IDS`, `GuideState.role`·`setRole`, `u7.role.*` 문구 ko·en.
- 정적 검사 단위 시험(`tests/u19-explorer-master-detail/server/static-check.test.ts`): `src/` 아래 `.ts`·`.tsx` 원문에 `'atlas.role'` 문자열과 `ROLE_STORAGE_KEY` 심볼 부재(tests·문서 제외 — AC14.1.2 시험이 그 값을 심음).
- 동작 시험: `atlas.role`에 임의 값을 심고 앱 시작 → 첫 화면 불변·오류 없음.

## 4. 상태·저장 (NFR5.191)

- 선택 = 주소 질의(지금 그대로). `activeOwner`·`running`·공유 저장 = 메모리뿐. 동작 구간 `localStorage.setItem`·`sessionStorage.setItem` 증가 0, cookie 불변을 웹 시험으로.

## 5. 경계 (NFR11.191)

- 앱 틀 확장은 `app-shell/`만(owner 판정 순수 함수 포함), 탐색은 `u1-walking-skeleton/`만, 가이드는 `u7-demo/`만. 상호 가져오기 금지(기존 ESLint 경계 규칙이 걸림 — 새 파일도 같은 블록 범위에 든다). 앱 틀은 id를 불투명 문자열로만 다룬다(단위 이름 비교·분기 없음 — 코드 검토).

## Assumptions & Open Questions

- [assumption] 공유 저장은 민감 값이 아닌 화면 선택 상태·이미 화면에 보이는 데이터 조각만 담는다. 새 저장 표면 아님.
