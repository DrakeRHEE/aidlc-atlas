# 논리 구성 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단위의 `nfr-requirements/`, `functional-design/`(BR125~BR128·4절 소비처 목록), C32~C34, U19 선례.

## 부품 지도

| 부품 | 파일 | 하는 일 | 실패 격리 |
|---|---|---|---|
| 판정(새, 순수) | `src/server/u6-governance/adoption/judge.ts`(검토 M-2 (a): `rules/**` 소유 글롭 밖의 새 하위 경로 — 거버넌스 모듈 안이라는 경계 의도는 유지, unit-of-work의 'rules/ 안' 문구에서 의도된 이탈로 기록) | FR5.3 표·버전 축(Q1 A)·유형·records-disagree — PATH_TARGETS에 이 파일 [u16-plugin-adoption] (28→29), 기존 `rules/**` [u6-governance] 불변 | 총함수(NFR6.161) |
| 슬롯 분리 필드(지연 메모) | 기존 u6 캐시 모듈(`index.ts`) | aidlc 판정 결과를 **첫 aidlc 요청 때** 같은 슬롯 홀더의 선택 필드로(검토 M-1 — 쿼리 없는 cold 경로 무영향, 키별 Promise 공유, 슬롯 버림 정책 공유; 사내 도구 배열 불변 — M4) | org-comparison·기존 perf/메모리 시험 불변 |
| 카탈로그 라우트 | `src/server/u6-governance/routes.ts`(+`/aidlc-plugins`) | C32 조립(자르기·readIssues 50), C33 kind 분기(쿼리 없음 네 키·바이트 동일), 400/404 | 폴더 실패는 folders에 남음 |
| C34 게이트 | `src/server/u6-governance/index.ts` | `aidlcAdoption(snapshotId)` — 같은 슬롯 읽기, 기존 409 재시도 | — |
| 열거 소비처 | FD 4절 목록(format.ts·index.ts·org-comparison.ts·시험 2곳) | 값 추가만, 단언 유지 | — |
| 화면 탭 틀 | `src/web/u6-governance/PluginsPage.tsx` | 탭 4(id: aidlc/status/internal/versions, 옛 값 매핑), 진입에 남음 | — |
| 탭 본문(지연) | `src/web/u6-governance/plugins-tabs/*`(새, governance-plugins 청크) | 카탈로그 Cards·적용 현황 표(u6-status-table)·사내 도구(양식+u6-internal-status-table) — 경계 래퍼(Suspense+오류+재시도) | 청크 실패는 본문 자리만 |
| 배지 | `src/web/app-shell/visual/AdoptionBadge.tsx`(새, C37) | 기호+글자 7상태 | — |
| 설정 양식 | `src/web/u2-ingestion/SettingsPage.tsx` | 종류 메뉴 plugin-folder + 오류 3문구 | 기존 양식 격리 |
| 프로젝트 칸 | `src/web/u6-governance/slots/GovernanceSlots.tsx` | kind=aidlc 전환 + FR9 문구 | 기존 실패 분기 유지 |
| 묶음 설정 | `vite.config.ts`·`scripts/check-bundle.mjs` | governance-plugins 그룹+한도, 재료 시험 갱신(값만) | check:bundle |

## 시험 구성 (NFR9.161·162)

- `tests/u16-plugin-adoption/server/` — 판정 전 조합·경계, 슬롯 분리·org-comparison 불변·세 경로 일치, C32/C33/C34 응답, 바이트 동일(캡처), 400/404, 규모(200/2,000×50)·메모리 케이스, 해시 불변, 로그 대역.
- `tests/u16-plugin-adoption/web/` — 탭 틀·옛 탭 매핑, 카드·표 두 축·유형·빈 상태·배지, 설정 양식 오류, FR9 칸, "설치됨" 부재, storage 0.
- `tests/e2e/u16-plugin-adoption/` — 샘플 7상태(AC13.1.1)·자동 등록(AC13.1.2)·장면 7·사내 도구 보존·axe 라이트·다크 × 탭 4 + 양식 오류.
- `vitest.config.ts`: include 두 곳 + PATH_TARGETS 28→29(+`vitest-config.test.ts` 동기화). 기존 시험 이동은 FD 4절 표(내용째 이동 포함, 전후 단언 수 기록).

## Assumptions & Open Questions

- [assumption] 탭 본문 지연화로 기존 PluginsPage 웹 시험은 lazy 해소 대기(findBy)로 값만 바뀔 수 있다 — U19 선례(15초 허용)와 같은 방식으로 처리하고 기록한다.
