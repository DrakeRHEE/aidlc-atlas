# 보안 요구사항 — U16 플러그인 카탈로그·적용 현황

> 입력: `functional-design/`(BR125~BR128), NFR2·NFR4·NFR5, project.md Forbidden, AC5.4.1~AC5.4.3.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.161 | 읽기 표면 불변: 판정·카탈로그는 스냅샷 파생(새 파일 읽기 없음). 새 쿼리 파라미터(`kind`)는 닫힌 스키마(`additionalProperties:false`)에 enum으로만 추가, 그 밖은 400 | 라우트 스키마 시험(400·404 케이스) |
| NFR2.162 | 기록 글자(이름·버전·설명·작성자·단계 이름)는 React 글자 자식만. 응답 층 자르기(이름 200 등, C32)는 판정 전 값과 분리 | ESLint(기존), 웹 시험(마크업 글자), 자르기 경계 시험 |
| NFR4.161 | 샘플 데이터 불변(U15가 7상태 완비). 시험 기대값은 기존 샘플 값 | 저장소 검사 시험 그대로 |
| NFR5.161 | 조회 전용(AC5.4.1~5.4.3, FD에서 Deferred로 넘어온 몫): (a) 화면·API에 설치·합성·켜기 버튼·경로 없음(웹·라우트 시험), (b) **파일 해시 불변 시험** — 샘플 플러그인 폴더·하니스 파일의 해시를 읽기 전후 비교해 동일, (c) `child_process` 부재 — **이미 덮인다**(검토 확인: `eslint.config.js`가 정적·동적 import를 모두 막고 `lint-boundaries.test.ts`가 고정) — 그 시험이 새 파일도 덮는지만 확인, (d) "설치됨" 계열 글자 부재(웹 시험) | 각 항목의 시험·린트 |
| NFR11.161 | 경계: 판정은 거버넌스 모듈 안의 전용 폴더 `src/server/u6-governance/adoption/`에(검토 M-2 — `rules/**` 소유 글롭과 겹치지 않게; unit-of-work의 'rules/ 안' 문구에서 의도된 이탈), 카탈로그 응답 조립은 u6 서버, 화면은 `src/web/u6-governance/`. u8 파일(`org-comparison.ts`)과 u8 시험은 **열거 값 추가만**(단언 유지). U16 서버는 U3 DirectoryQuery와 스냅샷만 가져옴 | ESLint 경계(기존), 코드 검토 |

## Assumptions & Open Questions

- 없음.
