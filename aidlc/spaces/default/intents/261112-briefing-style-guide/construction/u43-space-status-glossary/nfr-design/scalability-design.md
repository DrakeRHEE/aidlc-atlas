# 확장성 설계 — U43 u43-space-status-glossary

> 입력: 이 단위 NFR 요구 `nfr-requirements/scalability-requirements.md`(NFR1.434~1.436), 성능 설계 PD-1, U32 `anomalyWorld`(스페이스 200개).

| ID | 설계 | 한계 |
|---|---|---|
| SCD-1 (NFR1.434) | 응답은 스페이스 수만큼의 줄이다. 줄당 약 1KB 이하다. 메모 칸에 결과 배열 하나를 기억하고, 칸은 `MEMO_SLOTS` 2 그대로다. | 200 스페이스에서 응답 ≤ 200KB, 메모 칸 둘 |
| SCD-2 (NFR1.435) | 카드는 `ColumnLayout`(열 수는 폭에 따라 1~4)에 응답 순서대로 그린다. 가상 스크롤과 쪽 넘기기는 두지 않는다. 카드 하나는 작은 부품 다섯(머리 링크, 수 줄, 배지, 특이점 글자, 오래됨 줄)이다. | 200장 그리기 한 번 |
| SCD-3 (NFR1.436) | `GLOSSARY.terms`는 여섯 줄이다. `glossary-text.tsx`가 모듈을 읽을 때 `Map`을 한 번 만든다. `term-of-source.ts`는 출처 일곱 줄의 고정 `Map`이다. | 표 줄 ≤ 20 |
