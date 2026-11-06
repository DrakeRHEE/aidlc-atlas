# 보안 요구사항 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/functional-design/{rules.md BR88.7·BR89.2, functional-spec.md, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR2, NFR4, NFR5, NFR11), `inception/contract-design/contract-summary.md`(C19, C20, C26), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(CSP `default-src 'self'`, `127.0.0.1`, http-boundary 로그 규칙).
>
> 새 서버 경로 하나(`GET /api/v1/metrics/hero`, 읽기만)와 이 브라우저 localStorage 키 하나가 이 단위의 새 표면이다. 새로 읽는 파일은 없다 — 이미 읽은 스냅샷의 U4·U5 결과만 쓰므로 NFR2의 파일 크기 상한·경로 안전 규칙은 이 단위에 해당하지 않는다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.21 | 입력 검사: `/metrics/hero`는 쿼리 `timeZone` 하나만 받는다. 다른 이름이 있으면 400 `INVALID_INPUT`(details.fields에 이름만, 값은 되돌리지 않음), timeZone이 서버 시간대와 다르면 400. 본문·경로 변수 없음 | 경로 시험(모르는 쿼리, 다른 시간대, 값이 응답에 없음) |
| NFR2.22 | 개인정보 없음: 응답에는 수와 날짜만 있다. 사람 이름·이메일·personId·cloneId·인텐트 이름을 싣지 않는다 | 경로 시험(샘플 데이터 응답 글자에 사람 이름·`@`가 없음) |
| NFR2.23 | 바인딩·CSP·머리를 바꾸지 않는다. 응답은 `cache-control: no-store`. 경로 로그는 지난 http-boundary 규칙(경로 틀·상태·시간만, 쿼리 값 없음) | 경로 시험(no-store), 지난 바인딩·CSP 시험 |
| NFR2.24 | localStorage에는 `atlas.onboarding.dismissed` = `"1"` 하나만 쓴다(데이터·이름 없음). 읽은 값이 `"1"`이 아니면 닫지 않은 것으로 본다 | 화면 시험 |
| NFR2.25 | 화면 글자(기간 줄의 시간대 이름, 빈 이유)는 React 글자로만 그린다. 응답의 모르는 enum 값은 "알 수 없음"으로 그리고 그 값을 화면에 그대로 쓰지 않는다 | 화면 시험(모르는 emptyReason) |
| NFR4.21 | 시험 데이터(고정 입력, 인텐트 2,000개 생성기)는 지어낸 값이다. 실제 사내 데이터 없음(project.md) | 코드 리뷰, 지난 저장소 데이터 검사 |
| NFR5.21 | 조회 전용: ValueMetrics와 새 U4·U5 문은 기록 파일·설정에 쓰지 않는다. 안내 카드의 [샘플 모드 켜기]는 지난 U2 설정 저장 API를 그대로 부른다(새 쓰기 경로 없음) | 코드 리뷰, ESLint(서버 단위 쓰기 모듈 금지 — 지난 규칙) |
| NFR11.21 | 경계: U8 서버는 U4·U5를 `index.ts` 문으로만 쓰고, U3 화면은 U7·U8 화면 파일을 가져오지 않는다(시연 시작 버튼과 핵심 지표는 숫자 자리로만 받음). 새 `value-metrics/` 폴더는 기록 형식을 해석하지 않는다(record-reader만) | ESLint, 경계 린트 시험 |
