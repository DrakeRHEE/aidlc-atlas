# 기술 스택 결정 — U4 의사결정과 시간

> 입력: U1 `tech-stack-decisions.md`(앱 전체 스택), U2·U3 `tech-stack-decisions.md`, `construction/u4-decisions-time/functional-design/`(rules.md BR29, BR31.2, BR35.1, functional-design-questions.md Q3 B), 이 단계의 다른 요구 문서.
>
> 앱 전체 스택은 그대로다. U4는 기능 설계 Q3 B(마크다운을 꾸며 보기)에 따라 **실행 의존 둘**을 더한다. 그 밖은 새 의존 없이 만든다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다(Q3에서 요청자가 새 의존을 받아들임).

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| 마크다운 꾸미기 | `react-markdown` 10.x + `remark-gfm` 4.x (실행 의존, 버전은 `package-lock.json`으로 고정). `rehype-raw`는 쓰지 않고 `skipHtml`도 켜지 않는다(기본 동작: 원문 HTML은 요소가 되지 않고 글자로 보임, NFR2.23). 링크·이미지는 `components`(a, img)와 `urlTransform`을 직접 넘겨 BR31.2 허용 목록으로. 마크다운 구성 요소는 [열기] 때 동적 import로 불러와 첫 화면 묶음에 들어가지 않는다 | React 요소로만 그려 `dangerouslySetInnerHTML`가 없다. 원문 HTML을 끄는 설정이 기본에 가깝다. 표(GFM)를 지원. 널리 쓰이고 MIT | `marked` + `DOMPurify`: HTML 문자열을 만들어 넣어야 해 U1 `react/no-danger` 규칙과 부딪힘. `markdown-it`: 같은 이유 |
| 그래프 | 직접 만든 SVG React 구성 요소(시간 축, 단계 띠, 레인, 선, 점). 축 눈금·배치는 순수 함수 | 레인·점선·연결선·접기 같은 특수 모양을 차트 라이브러리로 만들기 어렵고, 접근성(점마다 Tab 정지점)을 직접 다뤄야 함 | Cloudscape 차트: 레인·구간 표현이 없음. d3: 크고 DOM을 직접 다뤄 React와 섞기 어려움 |
| 시간 규칙 | `src/shared/time-rules/`의 순수 TypeScript 함수(서버·화면 공용 빌드에 들어감, U1 `tsconfig` 두 곳이 `src/shared`를 포함) | C12, ADR-002, NFR11.5 | 화면 전용 모듈(U8이 서버에서 못 씀) |
| 찾기 | U3와 같은 메모리 색인 + `includes` | NFR2.26, U3 tech-stack 그대로 | 검색 라이브러리 |
| 날짜 표시 | `Intl.DateTimeFormat`(이 컴퓨터 시간대) | U1 그대로 | 날짜 라이브러리 |
| 화면 구성 요소 | Cloudscape `Container`·`Table`·`Pagination`·`ExpandableSection`(피드)·`SplitPanel` 또는 `Drawer`(산출물 패널)·`Popover`(점 상세)·`SegmentedControl`(그래프/표) | U1 결정 그대로 | — |

## 경계 규칙 (U1~U3에 더함)

- 시간 계산은 `src/shared/time-rules/`에만(NFR11.5). 서버 `src/server/u4-decisions-time/`와 화면 `src/web/u4-decisions-time/`가 가져다 쓴다.
- 기록 해석 넓히기(BR34)는 `src/server/record-reader/` 안에만(NFR11.6).
- 계층·사람은 U3 C11 창구(`u3-hierarchy-people/directory.ts`)로만 묻는다(U3 린트 규칙).
- 마크다운 의존은 `src/web/u4-decisions-time/markdown/` 한 곳에서만 import한다(ESLint `no-restricted-imports`로 다른 곳 금지) — 설정을 한 곳에서만 고칠 수 있게.

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR9.11 | 새 실행 의존은 `react-markdown`, `remark-gfm` 둘뿐이고 그 하위 의존을 포함해 `npm run audit` 높음 이상 0. 라이선스는 MIT·ISC·BSD·Apache-2.0만(`package-lock.json`의 새 패키지 `license` 필드 확인). 마크다운은 따로 나뉜 묶음(동적 import)이고 첫 화면 묶음 크기는 늘지 않는다, 그 묶음은 gzip 150KB 이하 | `package.json`·lock 비교, `npm run audit`, `vite build` 출력의 묶음 크기 |

## Assumptions & Open Questions

None.
