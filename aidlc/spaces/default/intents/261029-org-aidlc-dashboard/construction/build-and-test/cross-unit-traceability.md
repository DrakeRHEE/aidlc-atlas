# 단위 사이 추적 — AIDLC Atlas

> 입력: `aidlc engine sensor-traceability --stage build-and-test` 출력(이 단계에서 실행, pass true, uncovered 0), U1~U8 `code-generation/traceability.json`.

## 판정

**통과**: 요구사항 188개가 모두 인수 기준을 거쳐 단위와 파일에 이어진다. 이어지지 않은 ID는 0개다.

## 요구사항별

| 요구 | 덮임 | 거치는 인수 기준 |
|---|---|---|
| FR1.1 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5 |
| FR1.2 | 예 | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4 |
| FR1.3 | 예 | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4 |
| FR1.4 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5 |
| FR1.5 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5 |
| FR1.6 | 예 | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4 |
| FR1.7 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5 |
| FR2.1 | 예 | AC1.6.1, AC1.6.2, AC1.6.3, AC2.4.1, AC2.4.2, AC2.4.3 |
| FR2.2 | 예 | AC2.3.1, AC2.3.2, AC2.3.3, AC2.3.4 |
| FR2.3 | 예 | AC2.3.1, AC2.3.2, AC2.3.3, AC2.3.4 |
| FR2.4 | 예 | AC2.3.1, AC2.3.2, AC2.3.3, AC2.3.4 |
| FR2.5 | 예 | AC1.6.1, AC1.6.2, AC1.6.3, AC2.2.1, AC2.2.2, AC2.2.3, AC2.3.1, AC2.3.2, AC2.3.3, AC2.3.4 |
| FR2.6 | 예 | AC2.5.1, AC2.5.2, AC2.5.3 |
| FR3.1 | 예 | AC2.8.1, AC2.8.2, AC2.8.3 |
| FR3.2 | 예 | AC2.9.1, AC2.9.2, AC2.9.3, AC2.9.4 |
| FR3.3 | 예 | AC2.8.1, AC2.8.2, AC2.8.3 |
| FR3.4 | 예 | AC2.9.1, AC2.9.2, AC2.9.3, AC2.9.4 |
| FR4.1 | 예 | AC1.8.1, AC1.8.2, AC2.1.1, AC2.1.2, AC2.1.3 |
| FR4.2 | 예 | AC2.2.1, AC2.2.2, AC2.2.3 |
| FR4.3 | 예 | AC2.4.1, AC2.4.2, AC2.4.3 |
| FR4.4 | 예 | AC2.5.1, AC2.5.2, AC2.5.3 |
| FR4.5 | 예 | AC2.6.1, AC2.6.2, AC2.6.3 |
| FR4.6 | 예 | AC2.7.1, AC2.7.2, AC2.7.3 |
| FR4.7 | 예 | AC2.2.1, AC2.2.2, AC2.2.3, AC2.7.1, AC2.7.2, AC2.7.3 |
| FR5.1 | 예 | AC3.1.1, AC3.1.2, AC3.1.3 |
| FR5.2 | 예 | AC3.2.1, AC3.2.2, AC3.2.3 |
| FR5.3 | 예 | AC3.1.1, AC3.1.2, AC3.1.3 |
| FR5.4 | 예 | AC2.10.1, AC2.10.2, AC2.10.3, AC2.10.4 |
| FR5.5 | 예 | AC3.1.1, AC3.1.2, AC3.1.3 |
| FR6.1 | 예 | AC2.10.1, AC2.10.2, AC2.10.3, AC2.10.4 |
| FR6.2 | 예 | AC2.10.1, AC2.10.2, AC2.10.3, AC2.10.4 |
| FR6.3 | 예 | AC2.11.1, AC2.11.2, AC2.11.3 |
| FR6.4 | 예 | AC2.10.1, AC2.10.2, AC2.10.3, AC2.10.4 |
| FR7.1 | 예 | AC2.12.1, AC2.12.2, AC2.12.3, AC2.12.4 |
| FR7.2 | 예 | AC2.12.1, AC2.12.2, AC2.12.3, AC2.12.4 |
| FR7.3 | 예 | AC2.12.1, AC2.12.2, AC2.12.3, AC2.12.4 |
| FR7.4 | 예 | AC2.12.1, AC2.12.2, AC2.12.3, AC2.12.4 |
| FR7.5 | 예 | AC2.13.1, AC2.13.2, AC2.13.3, AC2.13.4, AC2.13.5 |
| FR7.6 | 예 | AC2.13.1, AC2.13.2, AC2.13.3, AC2.13.4, AC2.13.5 |
| FR7.7 | 예 | AC2.13.1, AC2.13.2, AC2.13.3, AC2.13.4, AC2.13.5 |
| FR8.1 | 예 | AC3.3.1, AC3.3.2, AC3.3.3 |
| FR8.2 | 예 | AC3.3.1, AC3.3.2, AC3.3.3 |
| FR8.3 | 예 | AC3.3.1, AC3.3.2, AC3.3.3 |
| FR8.4 | 예 | AC3.4.1, AC3.4.2, AC3.4.3 |
| FR8.5 | 예 | AC3.3.1, AC3.3.2, AC3.3.3 |
| FR9.1 | 예 | AC4.1.1, AC4.1.2, AC4.1.3 |
| FR9.2 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4 |
| FR9.3 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4 |
| FR9.4 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4 |
| FR10.1 | 예 | AC4.3.1, AC4.3.2, AC4.3.3 |
| FR10.2 | 예 | AC4.3.1, AC4.3.2, AC4.3.3 |
| FR10.3 | 예 | AC4.3.1, AC4.3.2, AC4.3.3 |
| FR11.1 | 예 | AC1.4.1, AC1.4.2, AC1.4.3 |
| FR11.2 | 예 | AC1.5.1, AC1.5.2, AC1.5.3 |
| FR11.3 | 예 | AC1.4.1, AC1.4.2, AC1.4.3 |
| FR12.1 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 |
| FR12.2 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 |
| FR12.3 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 |
| FR13.1 | 예 | AC1.7.1, AC1.7.2, AC1.7.3 |
| FR14.1 | 예 | AC5.2.1, AC5.2.2 |
| FR14.2 | 예 | AC5.3.1, AC5.3.2, AC5.3.3 |
| FR14.3 | 예 | AC5.3.1, AC5.3.2, AC5.3.3 |
| FR15.1 | 예 | AC5.4.1, AC5.4.2 |
| FR16.1 | 예 | AC5.5.1 |
| FR16.2 | 예 | AC5.6.1 |
| FR16.3 | 예 | AC5.7.1 |
| FR16.4 | 예 | AC5.8.1 |
| FR16.5 | 예 | AC5.9.1 |
| NFR1 | 예 | u1-walking-skeleton: NFR1.9, u1-walking-skeleton: NFR1.1, u1-walking-skeleton: NFR1.2, u1-walking-skeleton: NFR1.3, u1-walking-skeleton: NFR1.4, u1-walking-skeleton: NFR1.5, u1-walking-skeleton: NFR1.6, u1-walking-skeleton: NFR1.7, u1-walking-skeleton: NFR1.8, u2-ingestion: NFR1.1, u2-ingestion: NFR1.9, u2-ingestion: NFR1.10, u2-ingestion: NFR1.11, u2-ingestion: NFR1.12, u2-ingestion: NFR1.20, u2-ingestion: NFR1.21, u2-ingestion: NFR1.13, u2-ingestion: NFR1.14, u2-ingestion: NFR1.15, u2-ingestion: NFR1.16, u2-ingestion: NFR1.17, u2-ingestion: NFR1.18, u2-ingestion: NFR1.19, u3-hierarchy-people: NFR1.1, u3-hierarchy-people: NFR1.21, u3-hierarchy-people: NFR1.22, u3-hierarchy-people: NFR1.23, u3-hierarchy-people: NFR1.24, u3-hierarchy-people: NFR1.25, u3-hierarchy-people: NFR1.26, u3-hierarchy-people: NFR1.27, u3-hierarchy-people: NFR1.28, u3-hierarchy-people: NFR1.29, u3-hierarchy-people: NFR1.10, u3-hierarchy-people: NFR1.12, u3-hierarchy-people: NFR1.16, u3-hierarchy-people: NFR1.19, u3-hierarchy-people: NFR1.30, u3-hierarchy-people: NFR1.31, u3-hierarchy-people: NFR1.32, u3-hierarchy-people: NFR1.33, u4-decisions-time: NFR1.1, u4-decisions-time: NFR1.33, u4-decisions-time: NFR1.10, u4-decisions-time: NFR1.16, u4-decisions-time: NFR1.34, u4-decisions-time: NFR1.35, u4-decisions-time: NFR1.36, u4-decisions-time: NFR1.37, u4-decisions-time: NFR1.38, u4-decisions-time: NFR1.39, u4-decisions-time: NFR1.40, u4-decisions-time: NFR1.19, u4-decisions-time: NFR1.30, u4-decisions-time: NFR1.41, u4-decisions-time: NFR1.42, u4-decisions-time: NFR1.44, u4-decisions-time: NFR1.43, u5-cost: NFR1.1, u5-cost: NFR1.44, u5-cost: NFR1.10, u5-cost: NFR1.16, u5-cost: NFR1.45, u5-cost: NFR1.46, u5-cost: NFR1.47, u5-cost: NFR1.48, u5-cost: NFR1.19, u5-cost: NFR1.30, u5-cost: NFR1.33, u5-cost: NFR1.41, u5-cost: NFR1.49, u5-cost: NFR1.50, u5-cost: NFR1.51, u6-governance: NFR1.1, u6-governance: NFR1.51, u6-governance: NFR1.52, u6-governance: NFR1.53, u6-governance: NFR1.54, u6-governance: NFR1.55, u6-governance: NFR1.56, u6-governance: NFR1.57, u6-governance: NFR1.58, u6-governance: NFR1.59, u7-demo: NFR1.60, u7-demo: NFR1.61, u7-demo: NFR1.62, u8-reports-analytics: NFR1.1, u8-reports-analytics: NFR1.62, u8-reports-analytics: NFR1.52, u8-reports-analytics: NFR1.63, u8-reports-analytics: NFR1.64, u8-reports-analytics: NFR1.65, u8-reports-analytics: NFR1.66, u8-reports-analytics: NFR1.67, u8-reports-analytics: NFR1.68, u8-reports-analytics: NFR1.69, u8-reports-analytics: NFR1.70 |
| NFR2 | 예 | u1-walking-skeleton: NFR2.1, u1-walking-skeleton: NFR2.2, u1-walking-skeleton: NFR2.3, u1-walking-skeleton: NFR2.5, u1-walking-skeleton: NFR2.7, u1-walking-skeleton: NFR2.4, u1-walking-skeleton: NFR2.6, u1-walking-skeleton: NFR2.8, u2-ingestion: NFR2.1, u2-ingestion: NFR2.8, u2-ingestion: NFR2.9, u2-ingestion: NFR2.10, u2-ingestion: NFR2.13, u2-ingestion: NFR2.14, u2-ingestion: NFR2.15, u2-ingestion: NFR2.3, u2-ingestion: NFR2.11, u2-ingestion: NFR2.7, u2-ingestion: NFR2.12, u3-hierarchy-people: NFR2.1, u3-hierarchy-people: NFR2.15, u3-hierarchy-people: NFR2.17, u3-hierarchy-people: NFR2.18, u3-hierarchy-people: NFR2.19, u3-hierarchy-people: NFR2.20, u3-hierarchy-people: NFR2.3, u3-hierarchy-people: NFR2.16, u3-hierarchy-people: NFR2.21, u3-hierarchy-people: NFR2.22, u4-decisions-time: NFR2.1, u4-decisions-time: NFR2.22, u4-decisions-time: NFR2.25, u4-decisions-time: NFR2.23, u4-decisions-time: NFR2.24, u4-decisions-time: NFR2.26, u4-decisions-time: NFR2.27, u4-decisions-time: NFR2.28, u4-decisions-time: NFR2.16, u5-cost: NFR2.1, u5-cost: NFR2.28, u5-cost: NFR2.29, u5-cost: NFR2.30, u5-cost: NFR2.31, u5-cost: NFR2.16, u6-governance: NFR2.1, u6-governance: NFR2.31, u6-governance: NFR2.32, u6-governance: NFR2.33, u6-governance: NFR2.34, u6-governance: NFR2.35, u6-governance: NFR2.36, u6-governance: NFR2.3, u6-governance: NFR2.19, u6-governance: NFR2.26, u7-demo: NFR2.37, u7-demo: NFR2.38, u7-demo: NFR2.39, u7-demo: NFR2.40, u8-reports-analytics: NFR2.1, u8-reports-analytics: NFR2.40, u8-reports-analytics: NFR2.41, u8-reports-analytics: NFR2.42, u8-reports-analytics: NFR2.43, u8-reports-analytics: NFR2.44, u8-reports-analytics: NFR2.45 |
| NFR3 | 예 | u2-ingestion: NFR3.1, u2-ingestion: NFR3.2, u3-hierarchy-people: NFR3.1, u3-hierarchy-people: NFR3.2, u3-hierarchy-people: NFR3.3, u3-hierarchy-people: NFR3.4, u6-governance: NFR3.5 |
| NFR4 | 예 | u1-walking-skeleton: NFR4.1, u2-ingestion: NFR4.1, u2-ingestion: NFR4.2, u3-hierarchy-people: NFR4.1, u3-hierarchy-people: NFR4.2, u3-hierarchy-people: NFR4.3, u6-governance: NFR4.4, u7-demo: NFR4.5, u8-reports-analytics: NFR4.1, u8-reports-analytics: NFR4.5, u8-reports-analytics: NFR4.6 |
| NFR5 | 예 | u1-walking-skeleton: NFR5.1, u2-ingestion: NFR5.1, u2-ingestion: NFR5.2, u2-ingestion: NFR5.3, u2-ingestion: NFR5.4, u3-hierarchy-people: NFR5.1, u3-hierarchy-people: NFR5.4, u3-hierarchy-people: NFR5.5, u4-decisions-time: NFR5.1, u4-decisions-time: NFR5.5, u4-decisions-time: NFR5.6, u5-cost: NFR5.1, u5-cost: NFR5.6, u5-cost: NFR5.7, u6-governance: NFR5.1, u6-governance: NFR5.7, u6-governance: NFR5.8, u7-demo: NFR5.9, u8-reports-analytics: NFR5.1, u8-reports-analytics: NFR5.9, u8-reports-analytics: NFR5.10 |
| NFR6 | 예 | u1-walking-skeleton: NFR6.8, u1-walking-skeleton: NFR6.1, u1-walking-skeleton: NFR6.2, u2-ingestion: NFR6.9, u2-ingestion: NFR6.22, u2-ingestion: NFR6.1, u2-ingestion: NFR6.8, u2-ingestion: NFR6.21, u2-ingestion: NFR6.10, u2-ingestion: NFR6.11, u2-ingestion: NFR6.12, u2-ingestion: NFR6.13, u2-ingestion: NFR6.14, u2-ingestion: NFR6.15, u3-hierarchy-people: NFR6.29, u3-hierarchy-people: NFR6.4, u3-hierarchy-people: NFR6.23, u3-hierarchy-people: NFR6.24, u3-hierarchy-people: NFR6.25, u3-hierarchy-people: NFR6.26, u3-hierarchy-people: NFR6.27, u3-hierarchy-people: NFR6.28, u3-hierarchy-people: NFR6.30, u4-decisions-time: NFR6.33, u4-decisions-time: NFR6.34, u4-decisions-time: NFR6.35, u4-decisions-time: NFR6.23, u4-decisions-time: NFR6.36, u4-decisions-time: NFR6.37, u5-cost: NFR6.45, u5-cost: NFR6.41, u5-cost: NFR6.42, u5-cost: NFR6.47, u5-cost: NFR6.43, u5-cost: NFR6.44, u5-cost: NFR6.46, u6-governance: NFR6.49, u6-governance: NFR6.48, u6-governance: NFR6.50, u6-governance: NFR6.51, u6-governance: NFR6.52, u6-governance: NFR6.53, u7-demo: NFR6.57, u7-demo: NFR6.58, u7-demo: NFR6.59, u7-demo: NFR6.60, u7-demo: NFR6.61, u7-demo: NFR6.62, u8-reports-analytics: NFR6.63, u8-reports-analytics: NFR6.64, u8-reports-analytics: NFR6.65, u8-reports-analytics: NFR6.66, u8-reports-analytics: NFR6.67, u8-reports-analytics: NFR6.68 |
| NFR7 | 예 | u3-hierarchy-people: NFR7.5, u3-hierarchy-people: NFR7.6, u3-hierarchy-people: NFR7.7, u3-hierarchy-people: NFR7.8, u4-decisions-time: NFR7.9, u4-decisions-time: NFR7.10, u4-decisions-time: NFR7.11, u5-cost: NFR7.12, u5-cost: NFR7.13, u6-governance: NFR7.14, u6-governance: NFR7.15, u7-demo: NFR7.16, u7-demo: NFR7.17, u8-reports-analytics: NFR7.18, u8-reports-analytics: NFR7.19 |
| NFR8 | 예 | u1-walking-skeleton: NFR8.1, u2-ingestion: NFR8.1, u2-ingestion: NFR8.2, u3-hierarchy-people: NFR8.3, u4-decisions-time: NFR8.4, u5-cost: NFR8.5, u6-governance: NFR8.6, u7-demo: NFR8.7, u8-reports-analytics: NFR8.8 |
| NFR9 | 예 | u3-hierarchy-people: NFR9.7, u3-hierarchy-people: NFR9.8, u4-decisions-time: NFR9.10, u5-cost: NFR9.12, u6-governance: NFR9.13, u7-demo: NFR9.14, u8-reports-analytics: NFR9.15 |
| NFR10 | 예 | u1-walking-skeleton: NFR10.1, u1-walking-skeleton: NFR10.2, u1-walking-skeleton: NFR10.3, u2-ingestion: NFR10.1, u2-ingestion: NFR10.3, u2-ingestion: NFR10.4, u3-hierarchy-people: NFR10.5, u4-decisions-time: NFR10.6, u4-decisions-time: NFR10.5, u5-cost: NFR10.7, u5-cost: NFR10.5, u6-governance: NFR10.8, u7-demo: NFR10.9, u8-reports-analytics: NFR10.10 |
| NFR11 | 예 | u1-walking-skeleton: NFR11.1, u2-ingestion: NFR11.1, u2-ingestion: NFR11.2, u3-hierarchy-people: NFR11.3, u3-hierarchy-people: NFR11.4, u3-hierarchy-people: NFR11.1, u4-decisions-time: NFR11.5, u4-decisions-time: NFR11.6, u4-decisions-time: NFR11.1, u5-cost: NFR11.7, u6-governance: NFR11.8, u6-governance: NFR11.1, u7-demo: NFR11.9, u8-reports-analytics: NFR11.10 |
| AC1.1.1 | 예 |  |
| AC1.1.2 | 예 |  |
| AC1.1.3 | 예 |  |
| AC1.1.4 | 예 |  |
| AC1.1.5 | 예 |  |
| AC1.2.1 | 예 |  |
| AC1.2.2 | 예 |  |
| AC1.2.3 | 예 |  |
| AC1.2.4 | 예 |  |
| AC1.3.1 | 예 |  |
| AC1.3.2 | 예 |  |
| AC1.3.3 | 예 |  |
| AC1.3.4 | 예 |  |
| AC1.4.1 | 예 |  |
| AC1.4.2 | 예 |  |
| AC1.4.3 | 예 |  |
| AC1.5.1 | 예 |  |
| AC1.5.2 | 예 |  |
| AC1.5.3 | 예 |  |
| AC1.6.1 | 예 |  |
| AC1.6.2 | 예 |  |
| AC1.6.3 | 예 |  |
| AC1.7.1 | 예 |  |
| AC1.7.2 | 예 |  |
| AC1.7.3 | 예 |  |
| AC1.8.1 | 예 |  |
| AC1.8.2 | 예 |  |
| AC2.1.1 | 예 |  |
| AC2.1.2 | 예 |  |
| AC2.1.3 | 예 |  |
| AC2.2.1 | 예 |  |
| AC2.2.2 | 예 |  |
| AC2.2.3 | 예 |  |
| AC2.3.1 | 예 |  |
| AC2.3.2 | 예 |  |
| AC2.3.3 | 예 |  |
| AC2.3.4 | 예 |  |
| AC2.4.1 | 예 |  |
| AC2.4.2 | 예 |  |
| AC2.4.3 | 예 |  |
| AC2.5.1 | 예 |  |
| AC2.5.2 | 예 |  |
| AC2.5.3 | 예 |  |
| AC2.6.1 | 예 |  |
| AC2.6.2 | 예 |  |
| AC2.6.3 | 예 |  |
| AC2.7.1 | 예 |  |
| AC2.7.2 | 예 |  |
| AC2.7.3 | 예 |  |
| AC2.8.1 | 예 |  |
| AC2.8.2 | 예 |  |
| AC2.8.3 | 예 |  |
| AC2.9.1 | 예 |  |
| AC2.9.2 | 예 |  |
| AC2.9.3 | 예 |  |
| AC2.9.4 | 예 |  |
| AC2.10.1 | 예 |  |
| AC2.10.2 | 예 |  |
| AC2.10.3 | 예 |  |
| AC2.10.4 | 예 |  |
| AC2.11.1 | 예 |  |
| AC2.11.2 | 예 |  |
| AC2.11.3 | 예 |  |
| AC2.12.1 | 예 |  |
| AC2.12.2 | 예 |  |
| AC2.12.3 | 예 |  |
| AC2.12.4 | 예 |  |
| AC2.13.1 | 예 |  |
| AC2.13.2 | 예 |  |
| AC2.13.3 | 예 |  |
| AC2.13.4 | 예 |  |
| AC2.13.5 | 예 |  |
| AC3.1.1 | 예 |  |
| AC3.1.2 | 예 |  |
| AC3.1.3 | 예 |  |
| AC3.2.1 | 예 |  |
| AC3.2.2 | 예 |  |
| AC3.2.3 | 예 |  |
| AC3.3.1 | 예 |  |
| AC3.3.2 | 예 |  |
| AC3.3.3 | 예 |  |
| AC3.4.1 | 예 |  |
| AC3.4.2 | 예 |  |
| AC3.4.3 | 예 |  |
| AC4.1.1 | 예 |  |
| AC4.1.2 | 예 |  |
| AC4.1.3 | 예 |  |
| AC4.2.1 | 예 |  |
| AC4.2.2 | 예 |  |
| AC4.2.3 | 예 |  |
| AC4.2.4 | 예 |  |
| AC4.3.1 | 예 |  |
| AC4.3.2 | 예 |  |
| AC4.3.3 | 예 |  |
| AC5.1.1 | 예 |  |
| AC5.1.2 | 예 |  |
| AC5.1.3 | 예 |  |
| AC5.2.1 | 예 |  |
| AC5.2.2 | 예 |  |
| AC5.3.1 | 예 |  |
| AC5.3.2 | 예 |  |
| AC5.3.3 | 예 |  |
| AC5.4.1 | 예 |  |
| AC5.4.2 | 예 |  |
| AC5.5.1 | 예 |  |
| AC5.6.1 | 예 |  |
| AC5.7.1 | 예 |  |
| AC5.8.1 | 예 |  |
| AC5.9.1 | 예 |  |

## 인수 기준별 담당 단위와 대상

| 인수 기준 | 단위 | 상태 | 대상 파일 |
|---|---|---|---|
| AC1.1.1 | u1-walking-skeleton | OK | src/server/record-reader/index.ts |
| AC1.1.1 | u2-ingestion | OK | src/server/source-registry/register.ts |
| AC1.1.2 | u1-walking-skeleton | N/A | delivered by u2-ingestion (감사 기록 깨진 줄) |
| AC1.1.2 | u2-ingestion | OK | src/server/record-reader/audit.ts |
| AC1.1.3 | u1-walking-skeleton | N/A | delivered by u2-ingestion (등록 폴더 삭제 표시) |
| AC1.1.3 | u2-ingestion | OK | src/server/record-reader/audit.ts |
| AC1.1.4 | u1-walking-skeleton | OK | src/server/record-reader/safe-fs.ts |
| AC1.1.4 | u2-ingestion | OK | src/server/record-reader/safe-fs.ts |
| AC1.1.5 | u1-walking-skeleton | N/A | delivered by u2-ingestion (등록 시 기록 없음 안내) |
| AC1.1.5 | u2-ingestion | OK | src/web/u2-ingestion/SettingsPage.tsx |
| AC1.2.1 | u2-ingestion | OK | src/server/source-registry/git/sync.ts |
| AC1.2.2 | u2-ingestion | OK | src/server/source-registry/git/sync.ts |
| AC1.2.3 | u2-ingestion | OK | src/server/source-registry/git/http.ts |
| AC1.2.4 | u2-ingestion | OK | src/server/app-settings/secret-guard.ts |
| AC1.3.1 | u2-ingestion | OK | src/server/reread/manager.ts |
| AC1.3.2 | u2-ingestion | OK | src/server/app-settings/index.ts |
| AC1.3.3 | u2-ingestion | OK | src/server/reread/manager.ts |
| AC1.3.4 | u2-ingestion | OK | src/web/u2-ingestion/TopBar.tsx |
| AC1.4.1 | u1-walking-skeleton | N/A | delivered by u7-demo (시연 규모 데모 구성) |
| AC1.4.1 | u7-demo | OK | tests/u7-demo/server/scale.test.ts |
| AC1.4.2 | u1-walking-skeleton | OK | src/server/record-reader/remote.ts |
| AC1.4.2 | u7-demo | OK | tests/u7-demo/server/scale.test.ts |
| AC1.4.3 | u1-walking-skeleton | OK | tests/u1-walking-skeleton/server/demo-data.test.ts |
| AC1.4.3 | u7-demo | OK | tests/u1-walking-skeleton/server/demo-data.test.ts |
| AC1.5.1 | u2-ingestion | OK | src/web/u2-ingestion/TopBar.tsx |
| AC1.5.2 | u2-ingestion | OK | src/web/u2-ingestion/TopBar.tsx |
| AC1.5.3 | u2-ingestion | OK | src/web/u2-ingestion/store.ts |
| AC1.6.1 | u2-ingestion | OK | src/server/source-registry/register.ts |
| AC1.6.2 | u2-ingestion | OK | src/server/source-registry/register.ts |
| AC1.6.3 | u2-ingestion | N/A | U3가 프로젝트 키로 조직 지정을 저장(functional-spec.md 1절 넘기는 일) |
| AC1.7.1 | u2-ingestion | OK | src/web/u2-ingestion/messages.ts |
| AC1.7.2 | u2-ingestion | OK | src/web/u2-ingestion/messages.ts |
| AC1.7.3 | u2-ingestion | OK | src/server/app-settings/index.ts |
| AC1.8.1 | u1-walking-skeleton | N/A | delivered by u2-ingestion (설정이 없을 때 안내) |
| AC1.8.1 | u2-ingestion | OK | src/web/u2-ingestion/notices.tsx |
| AC1.8.2 | u1-walking-skeleton | OK | src/server/main.ts |
| AC1.8.2 | u2-ingestion | OK | src/server/main.ts |
| AC2.1.1 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/Dashboard.tsx |
| AC2.1.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/search-slots.test.tsx |
| AC2.1.1 | u5-cost | OK | tests/u5-cost/web/slots.test.tsx |
| AC2.1.2 | u3-hierarchy-people | OK | tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
| AC2.1.2 | u4-decisions-time | OK | tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
| AC2.1.2 | u5-cost | OK | tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
| AC2.1.3 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/Dashboard.tsx |
| AC2.1.3 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/dashboard.test.tsx |
| AC2.1.3 | u5-cost | OK | tests/u3-hierarchy-people/web/dashboard.test.tsx |
| AC2.2.1 | u1-walking-skeleton | OK | src/web/u1-walking-skeleton/ExplorerTree.tsx |
| AC2.2.1 | u3-hierarchy-people | OK | src/web/u1-walking-skeleton/ExplorerPage.tsx |
| AC2.2.2 | u1-walking-skeleton | N/A | delivered by u3-hierarchy-people (트리 화살표 키 조작) |
| AC2.2.2 | u3-hierarchy-people | OK | src/web/u1-walking-skeleton/ExplorerTree.tsx |
| AC2.2.3 | u1-walking-skeleton | N/A | delivered by u3-hierarchy-people (미분류 포함 합계 검증) |
| AC2.2.3 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/build.ts |
| AC2.3.1 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/build.ts |
| AC2.3.2 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/build.ts |
| AC2.3.3 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/assignments.ts |
| AC2.3.4 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/build.ts |
| AC2.4.1 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/ProjectDetailPage.tsx |
| AC2.4.1 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.1 | u5-cost | OK | tests/u5-cost/web/slots.test.tsx |
| AC2.4.1 | u6-governance | OK | tests/u6-governance/web/slots.test.tsx |
| AC2.4.2 | u3-hierarchy-people | OK | src/server/record-reader/repos-json.ts |
| AC2.4.2 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.2 | u5-cost | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.2 | u6-governance | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.3 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/ProjectDetailPage.tsx |
| AC2.4.3 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.3 | u5-cost | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.4.3 | u6-governance | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.5.1 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/SpaceDetailPage.tsx |
| AC2.5.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/search-slots.test.tsx |
| AC2.5.1 | u5-cost | OK | tests/u5-cost/web/slots.test.tsx |
| AC2.5.2 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/build.ts |
| AC2.5.2 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.5.2 | u5-cost | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.5.3 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/SpaceDetailPage.tsx |
| AC2.5.3 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.5.3 | u5-cost | OK | tests/u3-hierarchy-people/web/details.test.tsx |
| AC2.6.1 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/query.ts |
| AC2.6.2 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/directory/query.ts |
| AC2.6.3 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/IntentListPage.tsx |
| AC2.7.1 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/SearchBox.tsx |
| AC2.7.1 | u4-decisions-time | OK | tests/u3-hierarchy-people/web/search.test.tsx |
| AC2.7.2 | u3-hierarchy-people | OK | src/web/u3-hierarchy-people/slots.tsx |
| AC2.7.2 | u4-decisions-time | OK | src/web/u4-decisions-time/slots/NumberSlots.tsx |
| AC2.7.3 | u3-hierarchy-people | OK | tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
| AC2.7.3 | u4-decisions-time | OK | tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
| AC2.8.1 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/resolve.ts |
| AC2.8.2 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/resolve.ts |
| AC2.8.3 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/resolve.ts |
| AC2.9.1 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/mapping-store.ts |
| AC2.9.2 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/resolve.ts |
| AC2.9.3 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/mapping-store.ts |
| AC2.9.4 | u3-hierarchy-people | OK | src/server/u3-hierarchy-people/people/mapping-store.ts |
| AC2.10.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC2.10.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC2.10.3 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC2.10.4 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC2.11.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/search-slots.test.tsx |
| AC2.11.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC2.11.3 | u4-decisions-time | OK | tests/e2e/u4-decisions-time/decisions.spec.ts |
| AC2.12.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.12.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.12.3 | u4-decisions-time | OK | src/web/u4-decisions-time/graph/layout.ts |
| AC2.12.4 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.13.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.13.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.13.3 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.13.4 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC2.13.5 | u4-decisions-time | OK | tests/u4-decisions-time/web/graph.test.tsx |
| AC3.1.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC3.1.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC3.1.3 | u4-decisions-time | OK | tests/u4-decisions-time/web/detail.test.tsx |
| AC3.2.1 | u4-decisions-time | OK | tests/u4-decisions-time/web/outputs.test.tsx |
| AC3.2.2 | u4-decisions-time | OK | tests/u4-decisions-time/web/outputs.test.tsx |
| AC3.2.3 | u4-decisions-time | OK | tests/u4-decisions-time/web/outputs.test.tsx |
| AC3.3.1 | u5-cost | OK | src/server/u5-cost/ledger/summary.ts |
| AC3.3.2 | u5-cost | OK | src/server/u5-cost/ledger/summary.ts |
| AC3.3.3 | u5-cost | OK | src/server/u5-cost/ledger/summary.ts |
| AC3.4.1 | u5-cost | OK | src/web/u5-cost/CostPage.tsx |
| AC3.4.2 | u5-cost | OK | src/web/u5-cost/ShareBars.tsx |
| AC3.4.3 | u5-cost | OK | src/web/u5-cost/CostPage.tsx |
| AC4.1.1 | u6-governance | OK | tests/u6-governance/server/store.test.ts |
| AC4.1.2 | u6-governance | OK | tests/u6-governance/web/catalog.test.tsx |
| AC4.1.3 | u6-governance | OK | tests/u6-governance/web/catalog.test.tsx |
| AC4.2.1 | u6-governance | OK | tests/u6-governance/server/status.test.ts |
| AC4.2.2 | u6-governance | OK | tests/u6-governance/server/status.test.ts |
| AC4.2.3 | u6-governance | OK | tests/u6-governance/server/status.test.ts |
| AC4.2.4 | u6-governance | OK | tests/u6-governance/server/routes.test.ts |
| AC4.3.1 | u6-governance | OK | tests/u6-governance/web/versions-documents.test.tsx |
| AC4.3.2 | u6-governance | OK | tests/u6-governance/web/slots.test.tsx |
| AC4.3.3 | u6-governance | OK | tests/u6-governance/web/versions-documents.test.tsx |
| AC5.1.1 | u7-demo | OK | tests/e2e/u7-demo/demo.spec.ts |
| AC5.1.2 | u7-demo | OK | tests/e2e/u7-demo/demo.spec.ts |
| AC5.1.3 | u7-demo | OK | tests/e2e/u7-demo/demo.spec.ts |
| AC5.2.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.2.2 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.3.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.3.2 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.3.3 | u8-reports-analytics | OK | tests/u8-reports-analytics/web/export.test.ts |
| AC5.4.1 | u7-demo | OK | tests/u7-demo/web/role.test.tsx |
| AC5.4.2 | u7-demo | OK | tests/u7-demo/web/role.test.tsx |
| AC5.5.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.6.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.7.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.8.1 | u8-reports-analytics | OK | tests/e2e/u8-reports-analytics/reports.spec.ts |
| AC5.9.1 | u8-reports-analytics | N/A | 사내 도구 링크(US5.9)는 다음 인텐트로 넘김(BR69.1, functional-design Q1 A). 이번 버전은 /analytics/tool-links가 404임만 tests/u8-reports-analytics/server/routes.test.ts와 tests/e2e/u8-reports-analytics/reports.spec.ts에서 확인 |

## 덮이지 않은 것

없음.

AC5.9.1(사내 도구 링크)은 요청자 결정(U8 Q1 A)으로 다음 인텐트에 넘겨 N/A로 이어져 있다(BR69.1, deferred-backlog.md).

## Assumptions & Open Questions

None.
