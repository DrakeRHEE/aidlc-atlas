# 보안 설계 — U7 시연

> 입력: `construction/u7-demo/nfr-requirements/`security-requirements.md(NFR4.5, NFR2.37~NFR2.40, NFR5.9), `logical-components.md`, U1~U6 `security-design.md`(그대로 유효).

| 요구 | 설계 |
|---|---|
| NFR4.5 샘플 값 | U1 `demo-data.test.ts`의 검사 범위를 `demo/` 전체로 넓힌다(헬퍼에 `SAMPLE_ROOT = demo` 더하고 모든 파일의 이메일 example.com·URL `https://github.com/demo-*`/`docs.example.com`만 확인, 기존 확인은 그대로). `people-mapping.json`의 `displayName`은 지어낸 이름 허용 목록(시험 안 상수)과 대조 |
| NFR2.37 안내·배지 | 안내 줄은 `statusMeta.dataMode === 'demo'`이고 `/demo/featured`의 `selfIncluded`가 true일 때만(서버가 지금 스냅샷 출처에서 판단). 배지는 샘플 모드 + `ProjectDetailPage`가 넘긴 context `sourceIds`에 `demo:self`. 시험: 포함·제외 두 경우 |
| NFR2.38 주입 | 장면 글자·메모는 messages 상수, 대상 이름은 그리지 않거나 JSX 글자. 경로 `/projects/${encodeURIComponent(key)}`, `/intents/${encodeURIComponent(key)}`(U3·U4 paths 함수 재사용) |
| NFR2.39 역할 | `RoleSelect`가 localStorage 값을 알려진 id 목록과 대조, 아니면 'none'. 서버 요청 없음. 메뉴는 앱 틀이 그대로 그림(역할을 읽지 않음) |
| NFR2.40 대표 대상 | 응답 `{ mode, featuredProjectKey, featuredIntentKey, featuredPersonId: null, basis, selfIncluded }`만. 설정 파일 key 검사는 performance-design.md NFR6.58 |
| NFR5.9 읽기만 | `app.get('/demo/featured')` 하나. ESLint `src/server/u7-demo/**` 쓰기 fs·`child_process`·네트워크·런타임 RegExp 금지. 설정 파일은 `node:fs/promises` `readFile`만(읽기 fs는 허용) |

## Assumptions & Open Questions

None.
