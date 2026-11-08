# 기술 선택 — U16 플러그인 카탈로그·적용 현황

> 입력: `functional-design/`, `vitest.config.ts`(PATH_TARGETS 28곳), team.md, C32·C33·C34.

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.162 | 새 실행 의존 0개. 카드 Cloudscape `Cards`, 표·탭·배지 기존 부품. **지연 경계(검토 M1)**: 탭 본문을 `React.lazy` 고정 `import()` 청크 `governance-plugins`로 — `vite.config.ts` `codeSplitting.groups`에 그룹 추가, `scripts/check-bundle.mjs` `CHART_CHUNKS`에 한도와 함께 등록(제안 61,440B gzip, 실측 확정 — U19 explorer-panel 선례), 경계 래퍼(Suspense+오류 경계+다시 시도)는 u6 화면 안에. 관련 check-bundle 시험 재료에 청크 추가(값만) | NFR10, U19 선례 |
| NFR11.162 | 코드 위치: 판정 순수 파일 `src/server/u6-governance/adoption/judge.ts`(새 — rules/** 글롭 밖, 검토 M-2), 카탈로그 조립 `src/server/u6-governance/`(새 라우트 /aidlc-plugins 포함), 슬롯 분리 필드는 기존 캐시 모듈, 화면 `src/web/u6-governance/`(탭 넷·카드·표, 배지는 VisualKit `AdoptionBadge`), 계약은 `src/shared/contracts/plugins.ts`와 C32 응답 모양(새 계약 파일은 코드 생성에서 기존 배치 관례를 따름) | NFR11, components.md |
| NFR9.161 | 시험: server — 판정표 전 조합(6줄×버전 축×유형, pluginSelection 4상태, records-disagree 정의, 경계), 슬롯 분리 필드(사내 도구 배열 불변 — org-comparison 값 불변 시험), C32·C33·C34 응답, 바이트 동일 회귀(캡처 비교), 400/404, 규모(NFR1.162). web — 탭 넷·카드·표 두 축·유형 덧붙임·빈 상태·배지 글자, 설정 양식 오류 3문구, FR9 칸. e2e — `tests/e2e/u16-plugin-adoption/`: 샘플 7상태(AC13.1.1), 자동 등록(AC13.1.2), 장면 7, 사내 도구 탭 보존, axe 라이트·다크 × 탭 4. 폴더 `tests/u16-plugin-adoption/{server,web}/` include 추가. 기존 시험 이동은 FD 4절 표 | team.md, NFR7 |
| NFR9.162 | 경로별 95%: `src/server/u6-governance/adoption/judge.ts`를 [u16-plugin-adoption] 소유로 추가(28 → 29, FD m9). `rules/**` 기존 경로 소유자(`u6-governance`)는 불변(새 파일이 그 글롭 밖이라 u6 단독 실행 집계도 불변 — 검토 M-2 (a)). `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값 29 동기화(값만) | NFR9, team.md |
| NFR7.161 | 호환(전용 행): 쿼리 없음 바이트 동일(캡처 비교), `TRACE…` 아님 — `/plugin-status` 응답 모양 시험·`PLUGIN_STATE_INDEX` 길이 단언 값만 +1, 닫힌 열거 소비처 목록(FD 4절)대로 값 추가·단언 유지, 장면 7 선택자 `u6-status-table` 유지(새 표), 파일별 전후 단언 수 기록 — 바이트 동일·닫힌 열거 규칙은 FD 4절 목록을 따름 | NFR7, team.md |
| NFR3.161 | 접근성: axe 등급 무관 0건, 라이트·다크 × 탭 4(카탈로그·적용 현황·사내 도구·버전) + 설정 양식 오류 상태. 배지는 기호+글자(색만 금지), 표 키보드 탐색 기존 그대로, 셀 툴팁은 포커스로 열림(interaction-spec) | NFR3, team.md |
| NFR8.161 | 새 문구 ko·en: 탭 이름, 상태·버전·유형 글자, 빈 상태 3종, 설정 오류 3종, FR9 칸 문구. 기존 사내 도구 문구 키 불변 | NFR8 |

## Assumptions & Open Questions

- [assumption] `AdoptionBadge`는 C37대로 VisualKit 소유(U16이 만듦) — U18의 MetricCard 규격과 별개 부품.
