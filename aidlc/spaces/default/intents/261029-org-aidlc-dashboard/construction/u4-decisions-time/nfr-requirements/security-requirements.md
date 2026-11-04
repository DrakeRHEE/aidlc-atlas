# 보안 요구 — U4 의사결정과 시간

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR5), `construction/u4-decisions-time/functional-design/rules.md`(BR26.5, BR30.2, BR31.2, BR32.1, BR34), `inception/contract-design/contract-summary.md`(C5, C14), U1~U3 `security-requirements.md`(NFR2.1~NFR2.22, NFR5.1~NFR5.5, 그대로 유효).

## 위협 모델 (U4가 더하는 것)

| 위협 | 경로 | 대응 |
|---|---|---|
| 질문·답·Feedback 원문의 스크립트가 화면에서 실행됨 | 피드·그래프 상세·찾기 결과 | NFR2.25 |
| 산출물 마크다운의 HTML·위험한 링크·이미지로 스크립트 실행, 바깥 주소 불러오기 | [열기] 패널 | NFR2.23 |
| 산출물 열기로 목록 밖의 파일을 읽음 | `/outputs/content?path=` | NFR2.24 |
| 검색어로 서버를 멈춤 | `/decisions/search` | NFR2.26 |
| 의사결정 원문·사람 정보가 로그에 남음 | 요청·오류 로그 | NFR2.27 |
| 새 마크다운 의존의 취약점 | npm 의존 | NFR2.28 |
| 기록 읽기 넓히기가 출처를 바꿈 | record-reader | NFR5.6 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR2.23 | 마크다운 꾸미기는 원문 HTML을 요소로 만들지 않고 **글자로 보인다**(블록·인라인·표 셀 안 포함, react-markdown 기본 동작, `rehype-raw` 없음, `skipHtml` 쓰지 않음). 링크는 엔티티를 푼 뒤 앞뒤 공백·탭·제어 문자를 지우고 소문자로 본 스킴이 정확히 http:·https:일 때만 링크이고 새 창 + `rel="noopener noreferrer"`. `//host`, javascript:·data:·vbscript:·file:·그 밖은 글자. 상대 링크는 디코딩·역슬래시 정규화 뒤 산출물 목록 안일 때만 앱 안에서 연다. `#` 각주·제목 링크는 같은 패널 안 이동. 이미지는 불러오지 않는다(대체 글자). .md가 아닌 파일(.json, .html 등)은 꾸미지 않고 원문 글자. U1 CSP(`default-src 'self'`, `img-src 'self' data:`, `connect-src 'self'`)가 그대로 걸려 바깥 주소로 나가는 요청이 하나도 없다 (BR31.2) | 화면 시험: `<script>`, `<img onerror>`, `[x](javascript:alert(1))`, `[x](JaVaScRiPt:...)`, `[x]( javascript:...)`, `[x](java&#09;script:...)`, `[x](&#106;avascript:...)`, `[x](data:text/html,...)`, `[x](//evil.example)`, `[x](%2e%2e/%2e%2e/etc)`, `[x](..\\..\\x)`, `![a](http://evil.example/p.png)`, 표 셀 안 `<b>`, `.html` 산출물 — 실행·요청 0, HTML은 글자로 보임, http 링크에 rel 있음. 끝-끝 시험: 콘솔 CSP 위반 0 |
| NFR2.24 | `/outputs/content`는 그 인텐트 stageOutputs(리뷰 사본 포함)에 **정확히 같은 경로**가 있을 때만 읽고, 워크스페이스 루트로 만든 safe-fs(U2 `createSafeFs`, 링크가 밖을 가리키면 거부)로 1MB까지 읽는다. 응답은 JSON + `X-Content-Type-Options: nosniff` + `Cache-Control: no-store`. 1MB 자르기는 UTF-8 글자 경계에서 한다(글자 중간을 자르지 않음). 404·400 응답은 요청한 path를 되풀이하지 않는다 | 시험: 목록 밖 경로·`..`·절대 경로·밖을 가리키는 링크 → 404 + 본문에 path 없음, 2MB 한글 파일 → 1MB 이하 + truncated + 깨진 글자 없음 |
| NFR2.25 | 질문·선택지·답·Feedback·지적 처리 note·리뷰어 이름·인텐트 이름은 React 글자 자식으로만 그린다(U1 BR5.5, `react/no-danger` 유지). 그래프 SVG 안의 글자도 `<text>` 글자 자식으로 | 화면 시험: `<script>alert(1)</script>`가 든 답이 글자로 보임 (AC2.10.3) |
| NFR2.26 | 의사결정 찾기 q는 200자 이하, 정규화 글자의 부분 일치(`includes`)만(정규식 없음). 거르기 값은 4096자 이하, 날짜는 `YYYY-MM-DD`, page 1~10000 (U3 NFR2.16과 같음). 400 응답은 U3처럼 `details.fields[{ field, reason }]`만 담고 q·값을 되풀이하지 않는다 | 시험: `(a+)+$`도 빠름, 각 400 사유, 400 본문에 q 없음 |
| NFR2.27 | 로그에 질문·답·Feedback 원문, 사람 이름·이메일, cloneId, 산출물 경로를 쓰지 않는다. U4 로그 줄은 수와 걸린 시간만, 요청 로그는 U3가 바꾼 경로 틀(`route`)만(query의 q·path 없음) | 시험: debug 수준에서 찾기·열기·상세를 거친 뒤 로그에 시험 원문·이름·경로 0건 |
| NFR2.28 | 마크다운 의존은 널리 쓰이는 유지 중인 MIT 계열 패키지로, 원문 HTML 처리 플러그인을 쓰지 않는 설정으로 고정한다(tech-stack-decisions.md). `npm run audit` 높음 이상 0 유지 | `package.json` 확인, `npm run audit` |
| NFR5.6 | 기록 읽기 넓히기(BR34.1~BR34.3: 사건 목록, 상태 파일 Stage Progress, source-manifest writes 수)와 산출물 열기는 읽기만 한다 | 시험: 읽기 전후 출처 파일 해시 같음 |

## Assumptions & Open Questions

None.
