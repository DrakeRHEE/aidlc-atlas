# 기술 선택 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `functional-design/`, `inception/requirements-analysis/requirements.md`(NFR9 품질, NFR10 새 의존 없음, NFR11 경계), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `vitest.config.ts`(`PATH_TARGETS` 22곳), team.md(Testing Posture, Code Style).

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.151 | 새 실행 의존 0개. TypeScript + Node 내장(`node:crypto` SHA-256 — 출처 id, `node:path`)과 지난 안전 fs만 쓴다. frontmatter는 앞 블록의 `slug:`·`target:` 줄만 직접 읽는다(YAML 라이브러리 없음) | NFR10 |
| NFR11.152 | 코드 위치: 새 해석은 `src/server/record-reader/plugins.ts`(플러그인 폴더·frontmatter, **크기 한도 JSON 읽기와 frontmatter 앞부분 읽기도 이 파일**)와 `src/server/record-reader/harness-plugins.ts`(도장·그래프, `harness.json` 결과 해석)에 둔다. 다른 새 파일은 만들지 않는다. `source-registry/register.ts`의 `sourceIdFor`는 `plugin-folder`에 `plugin-` 접두어를 내도록 고친다(지금은 local이 아니면 `git-`). `u2-ingestion/routes.ts`의 `registerBody` 열거와 라우트 body 타입, `RegisteredSourceKind`에 `plugin-folder`를 더한다. `index.ts`에서 내보낸다. 공유 모양은 `src/shared/contracts/records.ts`(C30)와 `sources.ts`(C31)에 더한다. 출처 종류는 `source-registry/register.ts`, 샘플 출처는 `u1-walking-skeleton/demo-sources.ts`, 샘플 줄은 `u2-ingestion/routes.ts`, 문제 수 더하기는 `snapshot/index.ts`에 둔다 | NFR11, components.md |
| NFR9.151 | 시험: Vitest server — 등록 검사, 폴더 훑기(링크·`dist`·점 폴더), 매니페스트·frontmatter·도장·그래프 해석(한도 경계 포함), 문제 수, 스냅샷 모양, 샘플 줄, 성능·규모, 경계 린트, 저장소 검사(샘플). Vitest web — 설정 화면의 `plugin-folder` 문구 키 ko·en 존재, 샘플 줄에 삭제 버튼 없음. 끝-끝 — 샘플 모드 설정 화면 axe 라이트·다크 0건. 시험 폴더는 `tests/u15-plugin-records/{server,web}/`이고 `vitest.config.ts` 프로젝트 목록 두 곳에 더한다 | team.md Testing Posture |
| NFR9.152 | 경로별 95% 기준: 새 파일 `src/server/record-reader/plugins.ts`, `src/server/record-reader/harness-plugins.ts`를 `PATH_TARGETS`에 더하고 소유자는 [u15-plugin-records]로 한다(U15 시험만으로 두 파일 전체를 덮음). 전체 80%는 그대로 | NFR9, team.md(소유 단위 규칙) |
| NFR9.153 | 샘플 감사 기록: `scripts/make-demo-audit.mjs`의 `DEMO_INTENTS` 맨 끝에 studio 인텐트를 더한다. `npm run demo:audit`로 만들고 `demo:audit:check`가 확인한다 | BR114.3, Q2 A(기능 설계) |
| NFR3.151 | 설정 화면 최소 변경(이 단위 몫): `SettingsPage.tsx`는 종류 칸을 `u2.settings.kind.<kind>` 문구로 그리는데 지금은 `local`·`git-hosting` 키만 있다. 이 단위가 `plugin-folder` 문구와 "샘플" 표시를 더하고, `sample: true` 줄에는 삭제 버튼을 두지 않는다(지울 수 없는 출처). 등록 양식의 종류 목록(`kindOptions`)에 플러그인 폴더를 넣는 것과 안내 글·오류 글자(시안 5절)는 U16이 맡는다. 지난 설정 화면 끝-끝·axe 시험(라이트·다크, 등급 무관 0건)이 그대로 통과해야 한다 | NFR3, team.md axe 규칙 |
| NFR8.151 | 새 문구: `u2.settings.kind.plugin-folder`(ko "플러그인 폴더", en "Plugin folder")와 샘플 표시(ko "샘플", en "Sample"). ko·en 둘 다 둔다 | NFR8 |

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 4·Minor 4) 반영: frontmatter 16KB 규칙을 한 뜻으로 정함(NFR2.152), 성능 측정을 함수 직접 측정과 첫 읽기·다시 읽기 목표로 바꿈(NFR1.152), 문제 수 계산식과 파일 종류별 +1 시험(NFR6.153, 계약 문장도 고침), 설정 화면 문구·샘플 줄 삭제 버튼(NFR3.151·NFR8.151), 핸들 읽기(NFR2.156), `lstat`·오류 메시지·링크 시험 벡터(NFR2.151·NFR2.154), 한도 단위(NFR2.152·NFR1.156), 파일 위치·`sourceIdFor`·U9 주석(NFR11.152·NFR7.151).
