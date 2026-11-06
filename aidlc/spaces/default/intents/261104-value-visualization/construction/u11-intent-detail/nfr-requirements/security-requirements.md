# 보안 요구사항 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/functional-design/{rules.md, functional-spec.md, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR2, NFR4~NFR7, NFR11), `inception/contract-design/contract-summary.md`(C27 주소, C26 자리), `construction/u10-visual-kit/nfr-design/security-design.md`(style prop은 변수 참조만, 글자로만 그림), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(CSP `default-src 'self'`, `127.0.0.1`).
>
> U11은 화면만 바꾼다. 새 서버 경로·저장·네트워크가 없다. 입력은 주소 query뿐이다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.11 | 주소 query(tab, focus, stage, unit, event, output)는 정해진 값·지난 검사만 받는다: tab은 정해진 다섯 값 밖이면 BR84.1의 기본값, focus는 허용값 `first-A` 하나뿐이고 모르는 값이면 무시(범위 전체), 나머지는 지난 U4 처리 그대로. query 값을 HTML·스타일·경로로 쓰지 않는다 | 화면 시험(모르는 tab, 모르는 focus → 전체 범위, `<script>` 글자 값) |
| NFR2.12 | 기록 글자(단계 이름, 사람 이름, 질문·답, 산출물 이름)는 간트 툴팁·그래프 이름·단계 경계선·LiveRegion 어디서든 React 글자 자식이나 SVG `<text>`·속성 값으로만 넣는다(`dangerouslySetInnerHTML` 없음) | 화면 시험(마크업 글자 벡터), ESLint `react/no-danger` |
| NFR2.13 | CSP·바인딩을 바꾸지 않는다. 그래프·간트 색은 `var(--atlas-…)` 참조만 style prop으로, 빗금 무늬는 SVG `<pattern>`(외부 자원 없음) | 끝-끝 CSP 위반 수집 0건 |
| NFR4.11 | 성능 시험용 큰 인텐트(점 2,000개)는 지어낸 기록으로 시험 폴더에만 둔다. 실제 사내 데이터 없음 | 기존 저장소 데이터 검사, 코드 리뷰 |
| NFR5.11 | 화면은 기록에 쓰지 않는다(읽기 전용 API만) | 지난 구조 그대로, 코드 리뷰 |
| NFR6.11 | 사건 0개, 실행 0개, 결정 1개, 범위 길이 0, 모르는 phase, 상태 파일 없음에서 던지지 않고 정해진 빈 상태·폴백을 보인다(BR85.1·85.3·86.2·86.6) | 순수 함수·화면 시험 |
| NFR7.11 | 지난 숫자 뜻은 그대로: 요약의 경과·대기(intentTotal), 그래프 점 글자·모양·사람 색·상세, 다른 단위 자리 값. 지난 시험의 기대값 변경은 frontend-components.md 7절 목록대로 값만 바꾸고 확인 수를 줄이지 않는다 | 기존 시험 전부 통과, 코드 요약에 변경 이유 |
| NFR7.12 | 시연 가이드 장면 1~8이 새 탭 구조에서도 강조 대상을 찾는다 | 끝-끝(demo.spec.ts) |
| NFR11.11 | 단위 경계 그대로: U4 화면은 U5·U8·U9를 가져오지 않는다(비용·추적은 자리로). 사람 결정 판정은 shared time-rules 하나 | ESLint 단위 경계 |
