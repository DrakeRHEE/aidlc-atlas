# 보안·신뢰성 요구사항 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/functional-design/{rules.md BR99.1~BR106.1, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR2, NFR4, NFR5, NFR6, NFR7, NFR8, NFR11), `inception/contract-design/contract-summary.md`(C29, 계약 소유 규칙), 지금 코드 `src/server/http/app.ts`(CSP `img-src 'self' data:`, 정적 파일 1년 불변 캐시, 점이 든 경로 JSON 404), `src/server/u5-cost/routes.ts`(일괄 key 검사 `splitKeys`), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`.
>
> 새 표면: 읽기만 하는 경로 하나(`/intents/progress`)와 정적 파일 하나(파비콘). 새 파일 읽기 없음 — 이미 읽은 스냅샷의 단계 목록만 센다. U14의 신뢰성·호환·언어 요구도 이 문서에 둔다(화면 다듬기라 따로 나눌 만큼 많지 않음).

## 보안

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.51 | `/intents/progress` 입력: `keys` 하나만(모르는 쿼리 400), 비었거나 50개·8,000자 넘으면 400, details.fields 이름만(값 되돌리지 않음). key는 지난 U5 일괄 경로(`splitKeys`)와 같이 쉼표로 나누고, 빈 조각이 있으면 400(details.fields에 `keys`만 — 시험 벡터 `a,,b`·끝 쉼표 `a,`·`,`). 모르는 key는 결과에서 빠짐(오류 아님 — 있는지 없는지 말고는 알려 주지 않음) | 경로 시험 |
| NFR2.52 | 응답 내용: intentKey·completed·doneStages·totalStages만. 단계 이름·사람·경로 없음. cache-control no-store | 경로 시험 |
| NFR2.53 | 화면 글자: 문서 제목·아바타·배지 옆 이름·경로 링크 글자는 기록 글자를 글자로만(React 글자, document.title은 글자 대입). HTML 해석 없음. 경로 링크 주소는 지난 탐색 주소 함수로 만들고 key는 주소 인코딩 | 화면 시험(마크업 글자 벡터) |
| NFR2.54 | 파비콘: 같은 출처 정적 SVG(빌드가 해시 이름을 붙임), 스크립트·외부 참조 없는 SVG. CSP·바인딩(`127.0.0.1`) 그대로 | 단위 시험(SVG 글자에 `<script`·` on*=`·`<foreignObject`·`href`/`xlink:href`의 외부 주소 없음), 빌드된 index.html에 해시 이름 icon 링크, 끝-끝(파비콘 200, CSP 0건) |
| NFR2.55 | 로그: 새 경로는 http 경계 줄만(경로 틀·상태·ms). key 값 없음 | 경로 시험 |
| NFR4.51 | 시험 데이터는 지어낸 값. 샘플 데이터는 바꾸지 않는다 | 코드 리뷰, 지난 저장소 검사 |
| NFR5.51 | 조회 전용: 새 경로와 계산은 읽기만. 설정 메뉴는 지난 설정 저장(언어·테마)과 다시 읽기만 부른다(새 저장 항목 없음) | ESLint(서버 단위 쓰기 금지 — 지난 규칙), 화면 시험 |

## 신뢰성·호환

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.51 | 진행률 요청 실패·빠진 key → 그 줄은 "✓ 완료"만, 앱 알림 없음, 목록은 그대로. 목록 줄과 C29 값이 어긋나면 C29가 이김(completed 참일 때만 숫자). 쪽·필터·정렬이 바뀐 뒤 도착한 앞선 요청의 응답은 버린다(요청한 key 집합이 지금 쪽의 완료 key와 같을 때만 반영) | 화면 시험(늦은 응답 순서 뒤바뀜) |
| NFR6.52 | 문서 제목: 상세 이름이 오기 전·404·라우트 바뀜 뒤 이전 이름이 남지 않음. 모르는 경로는 "AIDLC Atlas" | 단위 시험 |
| NFR7.51 | 지난 API 응답 값과 화면 숫자의 뜻 그대로(진행률은 새 경로). 시연 장면 1~8 선택자와 `top-bar-data-mode`·`u7-demo-start` 글자 그대로. 바뀌는 시험 기대값은 값만, 단언 수 유지, 이유는 코드 요약 | 끝-끝 시연 장면, 지난 시험 |
| NFR7.52 | 등록의 새 선택 필드(`topBarOrder`, 라우트 `titleKey`)는 없어도 지난 동작 그대로(기본값) | 단위 시험 |
| NFR8.51 | 새 문구 ko·en 모두(설정 메뉴, 필터 수, 진행률, 화면 이름, 아바타 미확인, 스켈레톤 busyLabel). 보이는 시각 글자(상대 시간, 툴팁 절대 시각, 상세 머리 시각)만 앱 언어·브라우저 시간대, 고정 ko-KR 없음. 칸·주·요일 집계 나눔은 지난 그대로 서버 시간대. 상대 시간 ko·en | 문구 시험(키 짝), 형식 시험 |
| NFR11.51 | 경계: 진행률 셈은 U3 서버(record-reader가 이미 해석한 stageChecklist의 mark·mode만 씀 — 기록 형식 해석을 새로 두지 않음). 새 화면 부품은 앱 틀 `visual/`(C25 더하는 변경)과 각 단위 화면 폴더. U3 화면은 U4·U5·U8을 가져오지 않음(지난 규칙) | ESLint, 코드 리뷰 |
