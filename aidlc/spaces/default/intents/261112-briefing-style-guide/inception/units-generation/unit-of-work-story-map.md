# 단위-스토리 표 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/user-stories/stories.md`(US1~US13, 56개, 공통 기준 C1~C8), `unit-of-work.md`(U30~U46), `unit-of-work-dependency.md`, `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`.
>
> 한 줄에 스토리 하나다. 스토리마다 그것을 구현하는 단위 하나를 적었다. 그 단위의 Functional Design이 그 스토리의 인수 기준 전부를 추적한다. 스토리를 두 단위가 나눠 맡는 줄은 없다(Q2 A).

## 스토리별 단위

| Story | Unit ID | Directory |
|---|---|---|
| US1.1 | U32 | u32-anomalies |
| US1.2 | U32 | u32-anomalies |
| US1.3 | U32 | u32-anomalies |
| US1.4 | U32 | u32-anomalies |
| US1.5 | U32 | u32-anomalies |
| US2.1 | U33 | u33-briefing-thread |
| US2.2 | U34 | u34-briefing-privacy |
| US2.3 | U34 | u34-briefing-privacy |
| US2.4 | U34 | u34-briefing-privacy |
| US3.1 | U33 | u33-briefing-thread |
| US3.2 | U33 | u33-briefing-thread |
| US3.3 | U33 | u33-briefing-thread |
| US3.4 | U33 | u33-briefing-thread |
| US3.5 | U35 | u35-bedrock-client |
| US3.6 | U35 | u35-bedrock-client |
| US3.7 | U36 | u36-briefing-controls |
| US3.8 | U44 | u44-org-briefing |
| US4.1 | U36 | u36-briefing-controls |
| US4.2 | U36 | u36-briefing-controls |
| US4.3 | U35 | u35-bedrock-client |
| US4.4 | U36 | u36-briefing-controls |
| US4.5 | U35 | u35-bedrock-client |
| US4.6 | U33 | u33-briefing-thread |
| US5.1 | U37 | u37-style-foundation |
| US5.2 | U37 | u37-style-foundation |
| US5.3 | U37 | u37-style-foundation |
| US5.4 | U37 | u37-style-foundation |
| US6.1 | U38 | u38-shared-components |
| US6.2 | U38 | u38-shared-components |
| US6.3 | U38 | u38-shared-components |
| US6.4 | U38 | u38-shared-components |
| US6.5 | U36 | u36-briefing-controls |
| US7.1 | U31 | u31-read-robustness |
| US7.2 | U31 | u31-read-robustness |
| US7.3 | U31 | u31-read-robustness |
| US7.4 | U31 | u31-read-robustness |
| US7.5 | U31 | u31-read-robustness |
| US8.1 | U30 | u30-shared-helpers |
| US9.1 | U39 | u39-screens-shell-dashboard |
| US9.2 | U39 | u39-screens-shell-dashboard |
| US9.3 | U40 | u40-screens-intent-detail |
| US9.4 | U40 | u40-screens-intent-detail |
| US9.5 | U40 | u40-screens-intent-detail |
| US9.6 | U40 | u40-screens-intent-detail |
| US9.7 | U41 | u41-screens-reports-cost |
| US9.8 | U41 | u41-screens-reports-cost |
| US9.9 | U42 | u42-screens-lists-settings |
| US9.10 | U42 | u42-screens-lists-settings |
| US9.11 | U42 | u42-screens-lists-settings |
| US9.12 | U42 | u42-screens-lists-settings |
| US9.13 | U42 | u42-screens-lists-settings |
| US10.1 | U43 | u43-space-status-glossary |
| US11.1 | U43 | u43-space-status-glossary |
| US11.2 | U43 | u43-space-status-glossary |
| US12.1 | U46 | u46-empty-states |
| US13.1 | U45 | u45-briefing-export-diff |
| US13.2 | U45 | u45-briefing-export-diff |

## 여러 단위에 걸치는 것 (교차 관심사)

| 항목 | 소유 단위 | 따르는 단위 | 확인 방법 |
|---|---|---|---|
| 공통 기준 C1~C8(axe 0건 라이트·다크, 키보드, ko·en, 응답 모양 불변, React 글자 자식, 다크 모드, 시험은 Bedrock 안 부름, verify·진입 한도) | 각 단위 | U30~U46 모두 | 단위마다 `npm run verify`와 코드 요약 |
| AC8.1.5 "새 특이점·브리핑 코드는 처음부터 두 헬퍼를 쓴다" | U30 | U32, U33, U35, U36, U43 | 따르는 단위의 코드 요약이 헬퍼 사용을 적는다 |
| 정적 스타일 시험(직접 CSS 값·hex) | U37 | U37 뒤에 짓는 모든 단위 | `npm run verify`의 정적 시험 |
| 새 화면 코드는 직접 CSS 없이 Cloudscape 부품만(U37 전에 지을 때) | U32·U33 | — | U37의 정적 시험이 나중에 확인 |
| ESLint 경계(새 폴더, Bedrock 가져오기, web-u2 허용) | U32(폴더), U33(Bedrock·진입 금지 문자열), U35(web-u2) | U34·U36·U43·U44·U45 | 경계 메시지와 린트 |
| 엷은 배지·대비 4.5:1 | U38 | U36, U39~U43 | 대비 시험 |
| 화면 자리 id(SLOT_OWNERS) | U32(셋), U43(팀 상황), U44(조직 요약) | U39(대시보드 순서) | 자리 시험 |
| PATH_TARGETS 95%(순수 파일: 특이점 판정, 사실 묶음, 응답 검증, 토큰 정의, 헬퍼) | U32, U33, U37, U30 | U34(사실 묶음 확장) | `vitest.config.ts` 항목 |
| 오래됨(SourceFreshness) | U31 | U34, 화면 배지 | 출처 실패 시험 |

## 단위 안에서 짓는 순서

Delivery Planning이 정하는 단위 사이의 순서와 따로, 각 단위 안의 순서는 팀 관행의 Ordering(층을 구현한 뒤 같은 단위 안에서 그 층의 시험)을 따른다.

| 단위 | 단위 안 순서 |
|---|---|
| U30 | 서버 헬퍼 → 서버 단위 이전 → 화면 훅 → 화면 단위 이전 → 각 층의 시험 |
| U31 | record-reader 상한·끝 N KB → reread-manager 마지막 정상 데이터·커서 → snapshot SourceFreshness → AnomalyDetector 시간 기준 → server-entry 로그 → 시험 |
| U32 | record-reader 결정 필요 행 → 판정 순수 파일 → AnomalyDetector 문·API → 자리와 특이점 목록 화면 → 시험·e2e |
| U33 | 사실 묶음 순수 파일 → 응답 검증 순수 파일 → 포트·가짜 → BriefingService(생성·캐시·합치기) → 기본 카드 → 경계·진입 금지 문자열 → 시험·e2e |
| U34 | 허용 목록·정리 → 가명표 → 오래됨 → 되돌리기 → 원문·실명 0건 시험 |
| U35 | 클라이언트 실측 결과 반영(NFR Design) → 실제 구현 → 결과 코드 → 추정 비용·로그 → 설정 저장·화면 → README → 시험(가짜) |
| U36 | 설정의 켜짐·동의 → 검사 순서·상한·횟수 → 미리보기 → 샘플 → 카드 규격 → 시험·e2e |
| U37 | 토큰 파일 → 정적 시험(실패 확인) → 값 옮기기 → 색 충돌 → 정적 시험 통과 |
| U38 | 페이지 틀·폭 → 배지 → 히어로·칩 → 표 → TableViewToggle → 대비 시험·e2e |
| U39~U42 | 화면마다: 4장 "관찰" → 규칙 적용 → 기존 시험 기대값 이전(단언 수 유지) → 캡처 전/후 |
| U43 | 용어집 → GlossaryPopover(지연) → 팀 상황 수 → 카드 → 사실 묶음 용어 id → 시험 |
| U44 | 조직 사실 묶음 → 조직 생성 → 대시보드 줄 → 시험 |
| U45 | 직전 브리핑 보관·비교 → 차이 표시 → 내보내기 → 시험 |
| U46 | 자리 목록 확정(FD) → 자리별 빈 상태 → 시험 |

## 빠짐 확인

- 스토리 56개가 모두 단위 하나씩에 배정됐다(위 표 56줄). 묶음별로 US1 5, US2 4, US3 8, US4 6, US5 4, US6 5, US7 4, US8 1, US9 13, US10 1, US11 2, US12 1, US13 2다. 우선순위로는 Must 38, Should 14, Could 4다. 앞 단계 대화에서 "55개"라고 한 것은 잘못 센 수다.
- 단위 17개가 모두 줄을 가진다: U30 1, U31 5, U32 5, U33 6, U34 3, U35 4, U36 5, U37 4, U38 4, U39 2, U40 4, U41 2, U42 5, U43 3, U44 1, U45 2, U46 1(합 57). U31의 다섯째 줄 US7.5는 2026-11-14 U31 기능 설계(Q7 B)에서 더한 새 스토리다.
