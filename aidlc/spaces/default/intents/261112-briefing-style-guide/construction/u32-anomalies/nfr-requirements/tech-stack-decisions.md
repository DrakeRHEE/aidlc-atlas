# 기술 선택과 그 밖의 비기능 요구 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/functional-design/`(functional-spec·rules·entities·frontend-components, 질문 Q1~Q4 A), `inception/requirements-analysis/requirements.md`(NFR3·4·5·7·9·11), `inception/contract-design/contract-summary.md`(C48 — counts 선택 필드 더함, C59, C60), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, U30 헬퍼, U37 토큰·정적 시험.

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 서버 | TypeScript, 새 폴더 `src/server/u11-briefing/`(anomalies 하위) | ADR(domain-design), 지금 관행(`u<n>-<이름>` 폴더) |
| id | `node:crypto` SHA-256 | 새 의존 없음. 이미 서버가 쓴다 |
| 재시도 | U30 `withStableSnapshot` | AC8.1.5 |
| 기록 읽기 | record-reader의 기존 stat·크기 상한 읽기 방식 | FR7.4, C60 |
| 화면 | React + Cloudscape(`Box`·`SpaceBetween`·`Badge`·`Link`·`Button`), U30 `useResource`·`LazyPlace`, U28 빈 상태 부품, U37 토큰 | 직접 CSS 없음(U37 정적 시험) |
| 시험 | Vitest(server·web·perf), Playwright(+axe) | 팀 관행 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR3.321 | 접근성: axe 위반은 등급과 상관없이 0건이다(라이트·다크). 심각도는 글자와 의미 색으로 보이고 색만으로 전하지 않는다. "모두 보기"는 `aria-expanded`가 있는 버튼이다. 상세 링크와 버튼은 키보드로 쓸 수 있다. 엷은 배지 글자 대비는 4.5:1 이상이다. | e2e axe(팀 상세·요약 탭·대시보드, 라이트·다크), 키보드 e2e |
| NFR4.321 | 문구는 모두 ko·en 쌍이다. 접두사는 `u11.anomalies.`이고, 종류 여덟, 심각도 셋, 근거 이름, 상태 문구, 켜는 링크가 있다. | 메시지 쌍 시험 |
| NFR5.321 | 기존 응답 모양과 숫자는 바뀌지 않는다. C48에는 선택 필드 `counts`만 더한다. 기존 `*_REQUIRED_FIELDS`는 바꾸지 않고, 새 `ANOMALY_REQUIRED_FIELDS` 계약 시험을 둔다. 데모 deferred-backlog 파일 때문에 기존 데모 수치가 바뀌면 이유를 적고 기대값만 고친다(단언 수 유지). | 계약 시험, 기존 시험 녹색, 코드 요약 이동표 |
| NFR9.321 | 순수 파일 둘은 새 파일이고, 경로 95% 이상이며, 이 단위의 시험만으로 덮는다. 하나는 판정 `src/server/u11-briefing/anomalies/detect.ts`이고, 다른 하나는 deferred-backlog 표 해석 `src/server/record-reader/deferred-backlog.ts`다. 표 해석은 글자를 받아 DecisionRow 목록을 돌려주는 순수 함수이고, stat·읽기는 기존 스페이스 읽기 코드가 맡는다. 두 경로를 PATH_TARGETS에 파일 경로 그대로(glob 없이) 더한다. 기존 record-reader 파일의 경로 목표는 건드리지 않는다. 줄 커버리지 80%는 그대로다. 시험은 바깥 모델을 부르지 않는다(이 단위에는 클라이언트가 없음). | PATH_TARGETS 53 → 55, verify |
| NFR9.322 | 단위 시험 고정 입력이 여덟 종류를 모두 덮는다. 종류마다 맞는 입력, 바로 아래 입력, 경계 값이 있다. 겹침 사례 (a)(b)(c)와 결정성(두 번 계산이 바이트 같음)도 시험한다. | 단위 시험 |
| NFR11.321 | 경계: 서버 `u11-briefing`은 앞 번호 단위의 문(u3·u4·u5·u9)과 snapshot·record-reader 형식만 가져온다. 웹 u3·u4는 `u11-briefing`을 가져오지 않는다(자리 등록). ESLint 경계 메시지는 41에서 47로 는다. 서버 쪽 셋(앞 단위 금지, 읽기 전용, 판정 순수)과 웹 쪽 셋(서버 금지, 화면 금지, 화면 경계)이다. 처음에는 43으로 적었으나 NFR Design `security-design.md` 2절에서 고쳤다. 메시지에는 `u11-briefing` 전체 이름을 쓴다. | 린트, 경계 시험 |
| NFR12.321 | 검증 기록은 Build and Test 몫이다. 이 단위는 단위·통합·e2e 시험과 측정(진입·청크·perf)을 코드 요약에 남긴다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR7(의존): 새 의존이 없다.
- NFR10(비용 통제): 바깥 호출이 없다. 브리핑 단위(U35·U36)의 몫이다.
