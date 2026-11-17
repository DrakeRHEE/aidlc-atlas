# 확장성 설계 — U35 u35-bedrock-client

> 입력: 이 단위 NFR 요구 `nfr-requirements/scalability-requirements.md`(NFR1.355~1.357), 기능 설계 `functional-design/rules.md`(BR352·BR354·BR356), 지금 코드 `src/server/u11-briefing/briefing/service.ts`(작업 색인·합류).
>
> 로컬 앱 한 사람 규모다. 수평 확장·분할·대기열은 두지 않는다. 설계는 메모리와 동시 호출의 한계만 정한다.

| ID | 설계 | 한계 |
|---|---|---|
| SCD-1 (NFR1.355) | 클라이언트 캐시는 현재 칸 하나다. 칸은 `{ key: \`${profileName}\u0000${region}\`, client, inFlight }`이다. 키가 같으면 다시 쓰고, 다르면 옛 칸을 은퇴시키고 새로 만든다. 은퇴 칸은 진행 중인 호출이 끝나면 `destroy()`된다(신뢰성 설계 RD-7). SDK 클라이언트는 자격 증명을 만료 전까지 스스로 기억한다 | 새 호출용 클라이언트 1개와, 끝나기를 기다리는 은퇴 칸(동시 작업 수 이하). 연결 풀은 SDK 기본 |
| SCD-2 (NFR1.356) | 동시 호출 수는 U33 작업 색인이 정한다. (범위, 언어)마다 작업 하나이고, 같은 요청은 합류한다. 바깥 호출의 최대 동시 수는 화면이 연 범위 수다. 기간당 횟수 상한은 U36이다 | 이 단위의 새 상한 없음 |
| SCD-3 (NFR1.357) | 모델 이름 표(`src/shared/briefing-models.ts`)와 단가 표(`src/server/u11-briefing/briefing/model-prices.ts`)는 상수 배열이다. 줄은 각 7개이고 상한은 20개다. 찾기는 `Map` 한 번이고, 모듈을 읽을 때 한 번 만든다 | 표 줄 ≤ 20(순수 시험) |
