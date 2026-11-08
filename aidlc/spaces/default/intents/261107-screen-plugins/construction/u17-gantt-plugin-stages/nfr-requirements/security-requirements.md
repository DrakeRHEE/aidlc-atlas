# 보안 요구사항 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `functional-design/`(BR129 — 스냅샷 파생, 새 파일 읽기 없음), `inception/requirements-analysis/requirements.md`(NFR2·NFR5·NFR11), U15가 이미 적용한 경로 안전·크기 상한.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.171 | 입력 검사: `/intents/:intentKey/stages`의 `intentKey` 검사는 지금 그대로(`checkKey`). 새 질의·새 본문·새 경로가 없다 | 기존 라우트 시험 그대로 |
| NFR2.172 | 기록 글자(플러그인 이름·슬러그·페이즈)는 React 글자 자식으로만 그린다(`dangerouslySetInnerHTML` 금지). 배지 글자도 같다 | 웹 시험 + 기존 ESLint 규칙 |
| NFR2.173 | 로그에 플러그인 이름·슬러그·경로를 더하지 않는다(U15·U16 규칙 유지 — 귀속은 로그 무추가) | 코드 검토 + 기존 로그 시험 |
| NFR5.171 | 조회 전용: U17은 **새 파일을 읽지 않는다**(귀속 입력은 U15가 읽어 둔 `pluginStageNodes`). 쓰기·`aidlc` 실행·설치·합성 경로가 없다 | server 시험(요청 전후 샘플 그래프 파일 SHA-256 동일) + 기존 child_process 금지 린트 |
| NFR11.171 | 경계: 귀속 판정은 `src/server/u4-decisions-time/timeline/` 안(기록 형식 해석이 아니라 스냅샷 값 조합이므로 record-reader로 옮기지 않는다), 묶기는 `src/web/u4-decisions-time/timeline/gantt-rows.ts` 안, 플러그인 색 토큰과 배지 부품은 **앱 틀 공용 시각 부품**(`src/web/app-shell/visual/`) 한 곳에 둔다(NFR11). U4는 U6를 가져오지 않는다(unit-of-work 경계) | 기존 ESLint 경계 규칙으로 충분하다 — U4→U6 가져오기 금지는 `tests/u6-governance/server/lint-boundaries.test.ts`(57행 'keeps every U6 file out of U4')가 이미 확인하므로 **시험을 더하지 않는다**(검토 R-5). 새 파일 둘이 기존 경계 규칙 범위에 드는지만 확인한다 |

## Assumptions & Open Questions

- [assumption] `PluginStageNode`는 U15가 크기 상한·경로 안전을 지켜 읽은 값이므로 U17에 새 상한이 필요하지 않다.
