# 보안·품질 요구 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`(BR241~243), `inception/requirements-analysis/requirements.md`(NFR2·NFR3·NFR4·NFR8·NFR9·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C46), codekb `technology-stack.md`(기존 http 경계·시험 체계).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.261 | 새 경로·새 쓰기·새 입력 표면이 없다 — 변경은 기존 응답의 열거 값 추가와 화면 표시뿐. 배지 문구는 messages의 고정 문구이고, 기록에서 온 글자(인텐트 이름 등)는 지금처럼 React 글자 자식으로만 그린다. 응답·로그에 사람 이름·기록 원문이 새로 들어가지 않는다 | NFR2 | 코드 검토(새 라우트·새 쓰기 0) + 기존 보안 시험 녹색 |
| NFR3.261 | 도입 전 행이 있는 추적 목록에서 axe 위반 **등급 무관 0건**, 라이트·다크 둘 다. 배지는 색만으로 구분하지 않는다(글자 배지 — "도입 전"/"Before tracing"). 키보드 조작(행 펼침·이동)은 기존 그대로. **도입 전 행의 원천(NFR 검토 R-02, 설계 검토 R-01로 확정)**: 데모 데이터는 바꾸지 않고(NFR7.261 보호), e2e가 **실행 때 만드는 임시 작업 공간**(지어낸 완료 인텐트 1개 — 설계·검증 기록 있음·코드 생성 추적 없음)을 `POST /api/v1/sources` + real 모드 전환으로 등록하고 끝에 원복한다 — `tests/e2e/u9-traceability/trace.spec.ts` 선례 그대로, 커밋되는 기록 폴더 없음 | NFR3·NFR4·NFR7, team.md | e2e axe 검사(라이트·다크, fixture 출처로 만든 도입 전 행 포함 상태) |
| NFR4.261 | 시험 fixture의 도입 전 인텐트는 전부 지어낸 값이다 — 실측 사례의 이름·수치를 시험 데이터로 쓰지 않는다. 실측 확인(기능 명세의 실측 확인 단계)은 로컬 실행으로만 하고 **요약만** 기록한다 | NFR4, project.md Forbidden | 시험 데이터 리뷰 + code-summary 확인 |
| NFR8.261 | 배지·보조 문구 등 새 문구는 ko·en 모두 messages에 둔다 — "도입 전"/"Before tracing"(목업 4절 확정 문구) | NFR8 | 단위 시험(ko·en 문구) |
| NFR9.261 | 줄 커버리지 80% 바닥과 경로별 기준을 낮추지 않는다. `trace-state.ts`의 기존 경로 기준(현재 소유 `u20-trace-chain`)은 NFR 설계가 유지·이관을 확정하되 **기준값은 그대로**다. NFR 설계가 놓치지 말 것 두 가지(NFR 검토 R-04): ① 읽기 불확실성 파생 함수는 경로 기준이 걸린 순수 파일(`trace-state.ts`)에 둔다 — 기준 밖(`index.ts`)에 두면 새 논리가 경로별 기준을 벗어난다. ② 소유를 `u20-trace-chain`과 `u26-trace-before` 둘로 넓히거나, U20 시험 갱신만으로 u20 범위 실행에서도 기준을 유지하거나 — 하나를 고른다. U20 결정표 시험의 갱신(세 값 → 네 값)은 단언 수를 줄이지 않고 이유를 코드 요약에 남긴다 | NFR9, team.md, 검토 R-05 | vitest 커버리지 + 기존 시험 기대값 리뷰 |
| NFR10.261 | 새 실행 의존 0 — `package.json`·`package-lock.json` 불변. 화면 변경이 진입 묶음에 더하는 양은 문구·분기 수준이므로 한도 709,610B 안(지금 703,696B, 여유 5,914B)에서 실측 확인한다 | NFR10 | 저장소 검사 + `npm run verify`의 묶음 검사 실측 |
| NFR11.261 | 경계 유지 — 판정은 server-u9 `trace-state.ts` 안에서만 확장하고, **record-reader는 바꾸지 않는다**(읽기 불확실성은 reader가 이미 보고하는 read issues에서 u9이 파생 — BR241.5). 계약 변경은 `trace.ts`의 열거 값 1개뿐(기존 `*_REQUIRED_FIELDS` 불변) | NFR11, NFR7, C46 | ESLint 경계 + 코드 검토(record-reader diff 0) |

## 위협 고려

- **입력 주입**: 새 입력 표면이 없다 — 판정 입력은 서버 내부 파생 값뿐(NFR2.261).
- **정보 노출**: 새 응답 필드가 없고 열거 값 하나만 추가된다. 실측 확인의 산출물은 요약뿐이며 사내 데이터는 커밋하지 않는다(NFR4.261).
- **표시 왜곡**: 완화 표시가 실패를 숨기지 않게 — 끊김 수는 보조 글자로 남고(BR242.2), 읽기 불확실 시 traced 유지(BR241.5)로 과소 표시를 막는다.
- 인증·인가: 로컬 단일 사용자 앱이라 기존대로 없음(범위 밖).

## Assumptions & Open Questions

- 없음.
