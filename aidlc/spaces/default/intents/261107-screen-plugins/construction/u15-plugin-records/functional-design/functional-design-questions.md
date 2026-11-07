# 기능 설계 질문 — U15 플러그인 기록 읽기

> 입력:
> - `inception/units-generation/unit-of-work.md`(U15 책임), `unit-of-work-story-map.md`(US4.1~US4.3, US13.1)
> - `inception/user-stories/stories.md`(AC4.1.1~AC4.3.2, AC13.1.1~AC13.1.4)
> - `inception/requirements-analysis/requirements.md`(FR4.1·FR4.2·FR4.6, FR5.1, FR13)
> - `inception/domain-design/components.md`(RecordReader, SourceRegistry, DemoSources, SnapshotStore)
> - `inception/contract-design/contract-summary.md`(C30, C31)
> - 참고 자료 `knowledge/documents/intent-briefs/2026-11-07-plugin-records.md`(실측 파일 모양)
> - 지금 코드: `record-reader/extras.ts`(`readHarnessFields`, `readJsonFile`, `addIssue`), `record-reader/types.ts`(`SourceKind` 넷, `ReadIssueReason`), `snapshot/index.ts`(`unreadableLines` = `UNREADABLE_REASONS`에 든 문제 수), `u1-walking-skeleton/demo-sources.ts`(`demo/workspaces/*` + `demo:self`), `u2-ingestion/routes.ts`(`GET /sources`는 등록한 출처만)
>
> 묻지 않고 정해 두는 것(앞 단계에서 정함):
> - 경로 안전, 읽기 전용, 크기 한도는 지금 RecordReader 규칙을 그대로 쓴다.
> - 읽기 문제는 지금 `addIssue` 흐름을 그대로 쓴다. 그래서 `/status` 수에 저절로 더해진다(C30).
> - 매니페스트 `dependencies`는 실측값이 **글자 배열**(`["core"]`)이다. C30에 적힌 "이름 → 버전 객체"는 이 실측값으로 바로잡는다(배열, 객체가 오면 키 이름만 씀).
> - 앱은 쓰지 않는다. `aidlc` 명령도 실행하지 않는다.

## Question 1
샘플 상태(FR13.3의 일곱 가지)를 어느 샘플 워크스페이스에 심을까요? 지금 샘플은 orders, insights(Claude), billing(Kiro), sandbox(하니스 없음)입니다.

A. 지금 워크스페이스에는 **하니스 파일만** 더한다. 인텐트·감사 기록은 건드리지 않는다.
   - orders: `prd-doc` 0.1.0과 `design-handoff` 0.1.0 도장, `plugins` 키 없음. 켜짐(키 없음), 버전 다름(폴더 저작 0.2.0), 오버레이형을 보인다.
   - insights: `prd-doc` 0.2.0 도장, `plugins: ["aidlc"]`, 그래프 노드 `enabled: false`. 합성됨·꺼짐을 보인다.
   - billing·sandbox: 지금 그대로 확인 불가다.
   - **새 샘플 워크스페이스 `studio`** 하나를 더한다. `prd-doc` 0.2.0 도장, `plugins: ["aidlc", "prd-doc"]`, 그래프 노드, 인텐트 하나를 둔다. 인텐트에서는 `prd-doc-generate`가 돌았고, `prd-doc-review`는 계획만 있고, 사라진 플러그인의 옛 단계 하나가 있다. 켜짐(배열)과 간트 네 경우를 보인다.
   - 지난 화면 숫자는 프로젝트 +1, 인텐트 +1만 바뀐다.
   (추천)
B. 새 워크스페이스 없이 지금 orders의 한 인텐트 감사 기록에 플러그인 단계 실행을 더한다. 프로젝트 수는 그대로지만, 그 인텐트의 단계 수·경과·대기·비용 같은 지난 숫자가 여럿 바뀐다
X. Other (please specify)

[Answer]: A

## Question 2
샘플 인텐트의 감사 기록(플러그인 단계 실행)은 어떻게 만들까요?

A. 지금 샘플 감사 기록과 같이 `scripts/make-demo-audit.mjs`의 고정 시드 생성 규칙에 더한다. `npm run verify`의 샘플 감사 기록 검사가 생성 결과와 파일이 같은지 지금처럼 확인한다. 하니스 JSON 파일(도장·`harness.json`·그래프)과 샘플 플러그인 폴더는 손으로 쓴 고정 파일로 둔다 (추천)
B. 감사 기록도 손으로 쓴 고정 파일로 둔다(생성 검사 대상에서 뺌)
X. Other (please specify)

[Answer]: A

## Question 3
샘플 플러그인 폴더를 출처로 어떻게 보일까요? (AC13.1.2: 샘플 모드의 출처 목록에 저절로 들어가 있음)

A. 샘플 플러그인 폴더는 저장소 안 `demo/plugins/`에 둔다.
   - 샘플 모드에서는 `DemoSources`가 이 폴더를 출처 id `demo:plugins`, 내부 종류 `demo-plugin-folder`로 더한다.
   - `GET /sources`는 샘플 모드일 때 이 출처를 읽기 전용 줄 하나(`kind: plugin-folder`, `sample: true`)로 끝에 붙인다.
   - 이 줄은 지울 수 없다. `DELETE`는 지금처럼 등록되지 않은 id라 404다.
   - 실제 모드에서는 이 줄이 없고, 등록한 플러그인 폴더만 읽는다.
   (추천)
B. 출처 목록에는 보이지 않고, 플러그인 화면 머리에만 "샘플 플러그인 폴더"라고 보인다
X. Other (please specify)

[Answer]: A
