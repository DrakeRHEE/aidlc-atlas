# 보안 설계 — U16 플러그인 카탈로그·적용 현황

> 입력: `nfr-requirements/security-requirements.md`(NFR2.161~NFR11.161), `functional-design/rules.md`(BR125~BR128).

## 1. 입력 검사 (NFR2.161)

- `kind` enum 추가는 두 질의 스키마(`additionalProperties:false`)에만. `aidlc` 외 값 400 `INVALID_INPUT`, kind/catalogId 종류 어긋남 404(C33). 새 파일 읽기 없음(스냅샷 파생).

## 2. 출력 취급 (NFR2.162, NFR2.163)

- 기록 글자는 React 글자 자식만. 응답 층 자르기(C32 상한)는 판정 뒤에 적용(비교는 원값). 로그에 플러그인 이름·경로 없음(U15 규칙 유지 — 판정은 로그 무추가).

## 3. 조회 전용 증명 (NFR5.161)

- (a) 버튼·경로 부재: 웹 시험(탭 4 전부) + 라우트 표 시험은 **실제 등록물을 읽는 방식**(`app.printRoutes()` 등 — 정의 파일 재독이 아님, 검토 m-4)으로 POST/PUT/DELETE 부재·`/aidlc-plugins`는 GET만임을 단언.
- (b) 해시 불변 시험: **server 시험으로 확정**(검토 m-4 — e2e 아님). 대상 집합: 샘플 플러그인 폴더의 전 파일 + 하니스 파일(`harness.json`·합성 도장·`stage-graph.json`). 카탈로그·현황·셀 요청 전후 SHA-256 비교.
- (c) child_process 부재: 기존 ESLint 규칙 + `lint-boundaries.test.ts`가 새 파일도 덮음을 확인(이미 경로 글롭이 u6 서버를 포함).
- (d) "설치됨" 계열 글자 부재: 웹 시험(AI-DLC 표·카드·칸 문구 전수).

## 4. 경계 (NFR11.161)

- 판정은 `adoption/judge.ts`(거버넌스 모듈 안 — `rules/**` 소유 글롭 밖, 검토 M-2), u8 파일·시험은 열거 값 추가만(단언 유지), U16 서버는 DirectoryQuery·스냅샷만 가져옴(기존 ESLint 경계 규칙 범위 확인 — 판정 폴더가 규칙 범위에 들도록). u9 `status-meaning.ts` 비대상(FD M1 교정).

## Assumptions & Open Questions

- 없음.
