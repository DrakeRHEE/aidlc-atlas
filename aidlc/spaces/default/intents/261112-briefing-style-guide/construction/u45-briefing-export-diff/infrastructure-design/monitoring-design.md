# 관측 설계(인프라) — U45 u45-briefing-export-diff

> 입력: `nfr-design/observability-design.md`(새 로그 줄 없음, 캡처 둘), `nfr-design/reliability-design.md`(실패해도 내보내기), `nfr-design/security-design.md` SD-5(콘솔·저장소 0건), 팀 관행(로컬 앱, 관측 도구·알림 없음)

- **로그:** 새 줄은 없다. 차이 계산·보고 절은 로그를 남기지 않는다. 기존 브리핑 로그 줄(토큰 수·추정 비용·결과 코드·버린 문장 수)은 그대로다. 직전 글자·사라진 안건 글자는 로그에 없다.
- **콘솔:** 보고 절은 조회·폴링 실패에도 콘솔에 쓰지 않는다. 내보내기 실패는 지금 U8 줄(`u8-export-failed`, 형식과 오류 이름만)이다. 청크 실패는 지금 LazyPlace 줄(`u11-anomalies-place-failed`, 오류 이름만)이다.
- **화면:** 조직 브리핑의 상태는 보고 절의 한 줄로 사람에게 보인다(일곱 상태). 차이는 카드의 차이 줄로 보인다.
- **캡처:** Build and Test 캡처 표에 보고 절(shown)과 차이 카드(펼침 열림)를 라이트·다크 × 1440px로 더한다. 데모 데이터만, git이 무시하는 폴더, 표와 해시만.
- **알림·대시보드:** 없다(team.md Deployment).
