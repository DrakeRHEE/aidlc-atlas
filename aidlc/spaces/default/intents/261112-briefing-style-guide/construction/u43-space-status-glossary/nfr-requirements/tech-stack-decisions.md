# 기술 선택 — U43 u43-space-status-glossary

> 입력:
> - 이 단위 기능 설계 `functional-design/{functional-spec,rules}.md`
> - `inception/requirements-analysis/requirements.md`: NFR7, NFR9, NFR11
> - 코드 지식 기반 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`
> - 팀 관행: 실행 의존은 허락한 것만, 새 코드는 `u<n>-<이름>` 폴더, PATH_TARGETS는 손으로 늘림, 경계는 `eslint.config.js`

| ID | 결정 | 근거 |
|---|---|---|
| NFR7.431 | 새 실행·개발 의존이 없다. 펼침은 Cloudscape Popover·Button이고, 카드는 Container·ColumnLayout·Box다. 모두 진입에 이미 있다. | `package.json` 그대로 |
| NFR11.431 | 코드 자리는 넷이다. **서버:** `src/server/u11-briefing/anomalies/`에 새 순수 파일 `space-status.ts`(팀 상황 계산: 막힘·수·첫 특이점·순서)와 라우트 한 줄. **용어집:** `src/shared/glossary/`에 순수 파일 둘. `glossary.ts`는 표와 표지이고, `term-of-source.ts`는 사실 출처 → termId 대응이다. 시계·파일·네트워크가 없다. **펼침:** visual-kit(`src/web/app-shell/visual/`)의 GlossaryPopover. 풀이 부분은 지연 청크 `glossary`다. **카드:** `src/web/u11-briefing/`(지연 청크 `anomalies`, NFR8.432 조건에 따라 `team-status`). ESLint는 셋을 막는다. (1) 웹에서 `glossary.ts`를 가져오는 파일은 풀이 지연 부분 하나뿐이다. (2) u11 화면은 u3 파일을 가져오지 않는다(지금 규칙). (3) 새 순수 파일 셋은 순수 규칙을 받는다. `space-status.ts`는 U32의 특이점 순수 블록에, `src/shared/glossary/*`는 새 블록 하나에 든다. 경계 메시지 수가 바뀌면 그 수와 이유를 코드 요약에 적는다. 정확한 블록 이름은 NFR 설계가 `eslint.config.js`를 읽고 정한다(검토 Minor). | NFR11, 팀 관행 Q10 A |
| NFR9.431 | 새 순수 파일 셋은 경로별 95% 이상이고, 소유는 U43이다. 셋은 `space-status.ts`, `glossary.ts`, `term-of-source.ts`다. 사실 묶음의 termId 대응을 `fact-pack.ts` 안이 아니라 `term-of-source.ts`에 두므로, U33 소유 `fact-pack.ts`에는 부르는 줄만 남는다(U34 선례). PATH_TARGETS(81 → 84)와 개수 시험을 함께 고친다. 시간 시험은 U32 perf 파일에 항목만 더하고, perf는 10파일 그대로다. | NFR9, 팀 관행 Testing Posture |
