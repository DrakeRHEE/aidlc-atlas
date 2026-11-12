# 보안 요구 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/functional-design/functional-spec.md`·`rules.md`(BR371~BR376), `inception/requirements-analysis/requirements.md`(NFR2), 코드 지식 베이스 `technology-stack.md`, 확정 팀 관행(Deployment — CSP 그대로, 127.0.0.1; Code Style — 기록·응답 글자는 React 글자 자식으로만), project.md Forbidden.
>
> 이 단위는 화면의 겉모양 값만 옮긴다. 새 입력 경계, 새 네트워크 호출, 새 저장소가 없다. 보안 요구는 "지금의 보호를 그대로 둔다"는 것이다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.371 | CSP를 바꾸지 않는다. 새 CSS(`tokens.css`)는 같은 출처의 묶음 파일로 들어간다. 인라인 `<style>`이나 `style-src` 완화는 없다. React의 `style` 속성 값만 `var(...)` 글자로 바뀐다. | 기존 CSP 시험(`tests/e2e/helpers/csp.ts`를 쓰는 명세)이 녹색이고, 서버 CSP 헤더 문자열이 그대로 |
| NFR2.372 | 정적 스타일 시험은 저장소의 소스 파일을 읽기만 한다. 쓰거나, 프로세스를 부르거나, 네트워크를 쓰지 않는다. 읽는 범위는 `src/web`·`src/shared` 아래다. | 시험 파일의 가져오기는 `node:fs`·`node:path`의 읽기 함수뿐(검토에서 확인) |
| NFR2.373 | 문구에서 기호를 빼는 일(▶·⚠)은 메시지 카탈로그의 글자만 바꾼다. 화면은 지금처럼 React 글자 자식으로 그리고, 마크다운·HTML 렌더는 없다. 아이콘은 Cloudscape `Icon`과 `iconName`뿐이고 SVG 글자를 직접 넣지 않는다. | 기존 `react/no-danger` 린트 통과, 바뀐 메시지 키의 ko·en 쌍 시험 녹색 |
| NFR2.374 | 시연·샘플 데이터는 바꾸지 않는다. 색을 고르는 실측은 저장소 밖으로 아무것도 보내지 않고, 결과 숫자만 기록에 남긴다. | `demo/` 변경 없음(source-manifest), 실측 임시 파일은 git이 무시하는 `test-results/` 안 |

## 위협 메모

- 색 값을 변수로 옮기다 상단 표시줄 글자와 배경이 같은 값이 되면, 데이터 모드(샘플·실제) 표시가 읽히지 않을 수 있다. 실제 데이터를 샘플로 착각하면 위험하다. 그래서 상단 표시줄 글자·배경 대비는 지금 값(4.5:1 이상)을 대비 시험으로 고정한다(tech-stack-decisions 2절 NFR3.373).
