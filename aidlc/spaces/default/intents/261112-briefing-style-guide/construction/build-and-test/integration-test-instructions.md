# 통합 시험 안내 — 특이점·브리핑·스타일 가이드 인텐트 (Standard)

> 입력: `inception/contract-design/contract-summary.md`(C48~C63), U30~U46 `code-generation/{unit-test-instructions,code-summary}.md`, team.md Testing Posture.

## 도구와 설정

- 단위·통합: Vitest. 순수·서버는 `server` 프로젝트(Node), 부품은 `web` 프로젝트(jsdom + Testing Library), 시간 실측은 `perf` 프로젝트(한 파일씩, 10파일), 힙은 `memory` 프로젝트.
- 끝-끝: Playwright(Chromium)와 실제 빌드 서버 둘이다. 4781은 샘플 데이터이고, 4782는 샘플 데이터에 `ATLAS_E2E_FAKE_BRIEFING=1`을 켜 실제 모드 통제를 가짜 모델로 흉내 낸다. `@axe-core/playwright`, 공용 헬퍼 `tests/e2e/helpers/`(`watchProblems`·`ensureNavigationOpen`·`axe`·`csp`·`settings`·`briefing`)를 쓴다. 콘솔 감시 명세는 `channel: 'chromium'`.
- 바깥 호출 없음: 서버 시험 파일은 첫 두 줄에서 `installNoNetwork()`(U35)를 부른다. Bedrock 시험은 실제 SDK에 주입한 요청 처리기를 쓰고 Bedrock을 부르지 않는다. CI에는 AWS 자격 증명이 없다.
- 시험 데이터는 지어낸 값만 쓴다. 샘플(데모) 기록, 저장소 밖 임시 데이터 폴더, `page.route` 응답 치환이다. 실제 사내 데이터는 쓰지 않는다(project.md Forbidden).

## 단위 사이 경계와 그것을 확인하는 시험

| 경계(계약) | 만드는 쪽 → 쓰는 쪽 | 확인하는 시험 | 어디서 |
|---|---|---|---|
| C48 `/anomalies` | U32 AnomalyDetector → U32 화면, U43 | `tests/u32-anomalies/server/{routes,service,detect-*,scope,contract}.test.ts`, web 시험, e2e `tests/e2e/u32-anomalies` | Node·jsdom·Chromium |
| C49 `/anomalies/spaces` | U43 → 팀 상황 카드 | `tests/u43-space-status-glossary/server/{routes-spaces,service-spaces,space-status}.test.ts`, e2e `tests/e2e/u43-space-status-glossary` | Node·Chromium |
| C50 `/briefings` 상태와 결과(`diff` 포함) | U33(U35·U36·U44·U45가 더함) → 카드·조직 줄·보고 절 | U33 `service-{states,cache,jobs,review}.test.ts`·`routes.test.ts`, U44 `service-org`, U45 `service-diff`·`diff`, web 카드·보고 절 시험, e2e U33·U44·U45 | Node·jsdom·Chromium |
| C51 `/briefings/preview` | U36 → 미리보기 모달 | `tests/u36-briefing-controls/server/preview.test.ts`, web preview-modal, e2e U36(가짜 서버) | Node·jsdom·Chromium |
| C52 POST `/briefings` | U33(U36 검사 더함) → 만들기·다시 만들기 | U33 routes·service-jobs, U36 `generate-order`·`counting`·`usage-ledger`, U44 동시 POST | Node |
| C53 `/briefings/settings` | U35(U36 켜짐·동의) → 설정의 브리핑 부분·동의 모달 | U35 `settings-{routes,store,rules}.test.ts`, U36 `settings-routes`·`consent-rules`·`controls-store`, U42 web briefing-save·needs-consent, e2e U35·U36·U42 | Node·jsdom·Chromium |
| C54 BedrockGateway 포트 | U33(가짜)·U35(실제) → BriefingService | U33 `fake-port`, U35 `bedrock-client`·`real-port`·`gateway-errors`·`wire-request`(주입한 요청 처리기, 바깥 호출 0) | Node |
| C55 사실 묶음 | U33 FactPackBuilder(U34·U43·U44) → 서비스·포트·미리보기 | U33 `fact-pack`, U34 개인정보 시험(가명·실명 0건), U43 `fact-pack-terms`, U44 `org-pack`·`fact-drafts` | Node |
| C56 모델 출력 | U33 BriefingVerifier → 서비스 | U33 `verify`·`numbers`, U44·U45 샘플 해시·버린 수 0 | Node |
| C57 오래됨·읽기 문제 | U31 → 모든 화면·특이점 | `tests/u31-read-robustness/server/{freshness,meta-all-routes,manager-*}.test.ts`, e2e `tests/e2e/u31-read-robustness` | Node·Chromium |
| C58 `withStableSnapshot()`·`useResource()` | U30 → 서버·화면 단위 | `tests/u30-shared-helpers/server/{stable,helper-imports}.test.ts`, web 시험 | Node·jsdom |
| C59 새 자리 일곱(`reports.org-briefing`, `SlotProps.onSection` 포함) | web-u3·u4·u8 자리 주인 → U32·U43·U44·U45·U10 등록 | U39·U24 dashboard-layout, U43 team-status, U44 org-line, U45 `summary-markdown`·`report-place`, 경계 린트 시험(web-u8 → u11 0건) | jsdom |
| C60 결정 필요 행 | record-reader → U32 | `tests/u32-anomalies/server/deferred-backlog-{parse,read}.test.ts` | Node |
| C61 공용 부품 속성 | visual-kit(U38·U43) → 화면 | U38 web 시험, U43 glossary-popover, e2e U38 | jsdom·Chromium |
| C62 용어집 | U43 → 사실 묶음·GlossaryPopover | `tests/u43-space-status-glossary/server/{glossary,term-of-source,evidence-terms}.test.ts` | Node |
| C63 단위 문 | 서버 u3·u4·u5·u6·u9·u10 → AnomalyDetector·BriefingService | U32 service, U33 `anomaly-asof`, U44 materials-org | Node |
| 묶음 경계(지연 청크 여덟, 금지 청크 단언, 서버 전용 글자) | `vite.config.ts` 그룹 → `check-bundle.mjs` | `npm run check:bundle`(Node 22·24로도), U31·U32·U33·U35·U36·U37·U43·U45 `check-bundle-*.test.ts` | Node(빌드 산출물) |
| 스타일 가이드 6장(정적·대비) | U37 토큰·U28 의미 색 → 모든 화면 | U37 정적 시험(hex·`font-size`·간격, 허용 목록 0), U28 meaning-colors, U38 대비, e2e U37·U39·U41(900px 상단 표시줄 한 줄, 컨테이너 간격 ≥ 20px) | Node·Chromium |

## 실행

```bash
npm test                 # 프로젝트 전체(커버리지, PATH_TARGETS 94곳)
npm run test:e2e         # 끝-끝 264개(약 8분, 잠자기를 막고 돌린다)
npm run check:bundle     # 묶음(빌드 뒤)
```

단위 한정 명령은 각 단위 `unit-test-instructions.md`에 있다. 이 단계는 서로 다른 명령을 한 번씩 돌렸다(test-results.md).

## Assumptions & Open Questions

- 실제 Bedrock 호출은 자동 시험 밖이다. 요청자가 승인한 수동 1회로 확인한다(team.md Q3 B, build-and-test-summary.md).
