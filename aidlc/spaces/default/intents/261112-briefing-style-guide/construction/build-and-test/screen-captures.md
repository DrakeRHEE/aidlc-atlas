# 화면 캡처 전/후 표 — 스타일 가이드 6장 (NFR12, team.md Q11 B)

> 입력: `inception/refined-mockups/mockups.md` 0.1(화면 19곳), 캡처 표 범위(19곳 × 라이트·다크 × 1440px, 대시보드·인텐트 요약·비용 × 900·1920px, 모달 두 줄), `inception/user-stories/stories.md`의 `[캡처 표]` 인수 기준.

## 찍은 방법

- **샘플 모드만** 찍었다. 데이터는 저장소의 데모 기록뿐이고, 실제 사내 데이터는 없다(project.md Forbidden).
- **전**: 태그 `v0.4.0`(직전 인텐트 시연 판)을 무시 폴더의 별도 worktree에서 빌드해 4791번으로 띄웠다. **후**: 지금 `main`(`210bba6`, 앱 코드는 U45 `46856dc`와 같음)을 4790번으로 띄웠다. 동의·미리보기 모달은 후에만 있다(4792번, `ATLAS_E2E_FAKE_BRIEFING=1`, 지어낸 프로필 이름, 가짜 모델 — 바깥 호출 없음).
- Chromium(Playwright), 전체 페이지 캡처(모달은 화면 크기), 높이 900px 창, 한국어. 인텐트·프로젝트·팀 화면은 `/api/v1/intents?page=1`의 첫 행을 썼다(프로젝트 `github.com/demo-platform/studio`, 팀 `github.com/demo-platform/studio/default`, 인텐트 `…/261103-prd-pilot`). 모달의 팀은 `github.com/demo-platform/orders/payments`다.
- **둔 곳**: `.aidlc-scratch/bt-captures/{before,after}/`(git이 무시하는 폴더). team.md는 예로 `test-results/`를 들었지만, Playwright가 끝-끝을 돌 때마다 그 폴더를 비우므로 옮겼다. 이미지는 커밋하지 않는다. 다시 보려면 `.aidlc-scratch/capture.mjs`와 `capture-modals.mjs`를 같은 서버에 다시 돌린다.
- 장수: 전 44장, 후 48장(44 + 모달 4), 합 92장.

## 사람이 확인할 것 (`[캡처 표]` 인수 기준)

`[캡처 표]` 인수 기준은 사람이 이 표의 캡처를 보고 판정한다(stories.md). 요청자가 게이트에서 본다.

- AC5.1.5 `display` 숫자는 화면당 한 줄(히어로 카드 행), 단위는 `body`·normal, 굵은 글씨는 제목과 숫자에만, 숫자는 `tabular-nums`(SG-4~6)
- AC5.2.5 상호작용 파랑이 데이터 표시에 쓰이지 않음(SG-8)
- AC5.3.1 카드는 Cloudscape `Container`만, 배지·칩은 둥근 모서리 4px·높이 20px(SG-10)
- AC5.3.2 그림자·그라디언트·장식 애니메이션 없음(SG-11)
- AC6.3.3 사람 화면의 같은 종류 출처 배지가 같은 모양(SG-22)
- accessibility-checklist의 `[캡처 표]` 줄: 색만으로 뜻을 전하지 않음(C2), 장식 애니메이션·타자 효과 없음(SG-11·SG-42), 200% 확대에서 카드·모달 글자 잘림 없음
- U43 NFR12.432: 팀 상황 카드(라이트·다크)와 풀이 여섯 글자

**이 단계가 찍으면서 본 것(판정은 요청자):** 동의 모달(`20-consent-modal-*`)의 왼쪽 칸 이름 '보내는 것'·'받는 곳'·'남는 것'이 칸이 좁아 한두 글자씩 줄바꿈된다. 글자가 잘리지는 않는다.

## 표 (화면·폭·테마·파일·sha256)

| 화면 | 폭 | 테마 | 파일 | 전 sha256 | 후 sha256 |
|---|---|---|---|---|---|
| 01-dashboard | 1440 | dark | `01-dashboard-dark-1440.png` | a269f1bc7f8c8f4690f4580e9455ed48b053a2aab8f2291bfb93dc692f370eb8 | 92d2caaeb1a1baddbf05fc277f033fdc0cfab210c729c24aa4e364260f156821 |
| 01-dashboard | 1440 | light | `01-dashboard-light-1440.png` | 5c5ed87ffea9ceba02f9b725c9e27b79f98489a9fd03ed863bbcc459777dc29b | ff892f91d39815fc353b05a5c87e2f3bd052b83ada63888d1acccf0467f7a96a |
| 01-dashboard | 1920 | light | `01-dashboard-light-1920.png` | c86aec077048bc11773c202f032a1e83e30ae9b91112a7bd2167f988cf6f557f | caf8f6f440ea232b0c12174c790e422f34083dabd58c6c2601f08cf719d8f4e9 |
| 01-dashboard | 900 | light | `01-dashboard-light-900.png` | c9dc475b9b2f6be3fdb2b77ef17e840f28eb2c363be5655428ac395d4a13316c | fd9fda62a3a1b05379666bc6ef8642b54d82f39c8630b18b73b905ea2afe49d2 |
| 02-explore | 1440 | dark | `02-explore-dark-1440.png` | ffe4629c5f77a9eabfae6459de6c220f3fd4db7818e89cf98031c4495b3a6bef | 9628f1637bcf5fb6431cd3ae2222d60fd5001080d091308ba18a575c6eeb6dc4 |
| 02-explore | 1440 | light | `02-explore-light-1440.png` | 8d9267c9139affd5b5967ab9c55781fd12d22e78e2abee92093efa5440b1f814 | b14826a7d11b80517b07368d4d1dfa47436c1ad33f1c8a06cca309d0304d9afb |
| 03-intents | 1440 | dark | `03-intents-dark-1440.png` | 86a68f00884d52c05d0a2a69bdacf6e42486a638c65868e9c685c9aa14270a17 | 2209d069603f3753de11e22792990a49f56cf963e099bd6ca758939de0beb6d9 |
| 03-intents | 1440 | light | `03-intents-light-1440.png` | 24ad361916ea2fa1cfd495766e86344a3c22f1b97c9ba2885bf60b35827da1b8 | 4886b072886d7e6c3ef822ec6beafeec8c94b63e718953d1147f2c92a9e2a0fd |
| 04-project | 1440 | dark | `04-project-dark-1440.png` | 4a88c079bdfa797f326a620fc686ec7fc0fc200a850ae2693352430a866e1c7a | ddd87c0bba912bd6dc7f7139c7826edd4398f9bfc3451ea915b9a82aee2e08a1 |
| 04-project | 1440 | light | `04-project-light-1440.png` | daf6a6207137842a2da4da9aa02071485af629c1080e816d88ea33b14d8b5b41 | 2bdc1e952c25072d3761dc42ac0ccfdd378a8067a6df731d4fdc6a698d1936b4 |
| 05-space | 1440 | dark | `05-space-dark-1440.png` | 87941163fe105b7e409917664e92385e6115850bab847f4687fc4ff9cc6bf593 | 12bf3cf267e3f513c796f1b0199ccf1767cb848cc5ae40ef067249eb88ebcc62 |
| 05-space | 1440 | light | `05-space-light-1440.png` | f22f5eb9a808417189288839902b9dd5c405632af0ac96972856168f7c197371 | af9cc258fb5051771804cfe8827b7f876339420d6a7bb2ec352da6313be4ab24 |
| 06-intent-summary | 1440 | dark | `06-intent-summary-dark-1440.png` | f1d193f51f5c474ac6f7cf2e93b9166f92a86cb869cd61e260bd4098da8e6c8c | 7962e6b1031be8ad74edfecdbb0fced56806ddd357fc80cadd325d073ad14ad7 |
| 06-intent-summary | 1440 | light | `06-intent-summary-light-1440.png` | 41b1e34c082e8d6056aa76f7658a88b3fa1020a16888459fdeb9a2e52cbc431e | c671f0b25b8e6ca5792a250f86249c4dc92730e72724199f82dafdc9f19792e3 |
| 06-intent-summary | 1920 | light | `06-intent-summary-light-1920.png` | a91531d33f7ca2e743904ebeb62ad4b9cbfb2299e68042087fd7a2c2af2f430b | e94d969c1fe3c9a15317e426364f9117ba5fdb775cdc93ad311cf0742232799f |
| 06-intent-summary | 900 | light | `06-intent-summary-light-900.png` | 7289dcf02f26df54b7a8ca313f053ec486d372235f2376c0f0b75561ab925d36 | 7d8f0896b9d3e3c4d20618ad3d9162e43190565e4745310add5a3cfc44a9fa8f |
| 07-intent-timeline | 1440 | dark | `07-intent-timeline-dark-1440.png` | 81f7cb616bb166eebadf3bf403b488a9326db58507f7e85aea1d557a2c875823 | 6749f60ee46929f6f832aef0fea8a90b95f89ef50a6eca784d245bab99f5fcb5 |
| 07-intent-timeline | 1440 | light | `07-intent-timeline-light-1440.png` | 068a3b6bc8fdb4e3fb1af7f99c00dfacb5921657b7957fa31f57edf534798320 | ea1dc1d200dbaffbfcfff1bd0fe031becfe1b27e995bc31672a8087a740a5821 |
| 08-intent-decisions | 1440 | dark | `08-intent-decisions-dark-1440.png` | 661178eb4860a611d54db02321bda0a65d2afae514cda0833100f47ee735c213 | 27c45a5d09b4e1a5c12b135ca46c919ddc7240e0bc4db82c8f202eab15c3eff0 |
| 08-intent-decisions | 1440 | light | `08-intent-decisions-light-1440.png` | be8ddf56cbfe8f6d1674734205baaf815e5203ff3e4a21cfd9152c7bf5733ee3 | fd39905cb0908431693bea0f48a69097a56dbe20aa8875b7372c8fde6260e85c |
| 09-intent-outputs | 1440 | dark | `09-intent-outputs-dark-1440.png` | 47781d2d3052ddcd8ed879d64d8f0fb9a6b362ea77c6451cc4bad34b9a708f48 | 4b799dde90afcf66c0a463ae80f387e3d3726c97f94158d60c3cc5e33d236e7c |
| 09-intent-outputs | 1440 | light | `09-intent-outputs-light-1440.png` | 5ee846c8839e1efe1e5d6fcce69ed9d0084673865d83914932e53db58f573084 | 9bed17c8bfe24ab5cc12f7a5311ce0f4390bb1a0946c49f642044a2112064a83 |
| 10-intent-trace | 1440 | dark | `10-intent-trace-dark-1440.png` | dd31f509c5622d70fd02877bf34e6057e3c2d18d544cd6475e3f1fb54cba5de2 | 1bb1ad7773bc7be566921f465a1f13d013b458c31c9d4d07c28a910b67773dd6 |
| 10-intent-trace | 1440 | light | `10-intent-trace-light-1440.png` | d498304af4304289a75cf9b0d0f75f710daac6493ac5824fe2c8393eb0886a04 | 2a74d19efd05dd61ff542a2dad409ad789d39ae0a515b50266ac195a5d5ac13f |
| 11-decisions | 1440 | dark | `11-decisions-dark-1440.png` | 650f853e16174236acb65fc62e5a4f10d277ab833e72ee2a1a0822692152ebea | a3eab2445cd01099b58d7b19dca1caa9a4bdb10d54d11bbcb7bf2a2165d62dac |
| 11-decisions | 1440 | light | `11-decisions-light-1440.png` | e9e6e956b6a5882c886c27c70dfbb89e7fbd44fa41a978eaa43c96cc6252a4b4 | da22c7bb442e0fca050e276a62c647eceba31fbc2c5661425215114c073eb6eb |
| 12-cost | 1440 | dark | `12-cost-dark-1440.png` | c0dd96fa9d5c253509fe6aea496345f928dbd1901f81fa0bf30586560da21152 | 10f030c0f5356cf9a023c987a1bd00911281fe9cf46c23926ec40240fca8c29c |
| 12-cost | 1440 | light | `12-cost-light-1440.png` | c9b7f4f6c8632fb8d137836ab09091f601d3f6c3e0654429cd7f8b1899c3a71f | 424f2ddabb2851533f0fa78a64bb11d36aa965802620559bf8dec57e36e9169e |
| 12-cost | 1920 | light | `12-cost-light-1920.png` | 0e6df69c526effed0ae230cb797dd2b19c562cc8facc68c3e6491ec691772a06 | af2923c58a3e4806c068784f6587b76127041a60b5db55255512aea1116014c8 |
| 12-cost | 900 | light | `12-cost-light-900.png` | c1dd5cd07ebfc3624a293bfe46e405f70df1b3c64e19ae27a7a06687724fc8d3 | b9df35880b50e9bdaff5b70418e0546efbf747b9aed6b90247b10a89f8a11a84 |
| 13-trace | 1440 | dark | `13-trace-dark-1440.png` | 9773b34e79eacf8e8191a858b5e9f631e8ca980ba69f26d5ed85339389ced1da | 9c480fba7a32c1a783bde3bbde41fb078f455ade8552ffdc338c1cf2ebcd3635 |
| 13-trace | 1440 | light | `13-trace-light-1440.png` | afcca4a8cd48c1ea878c64547dcf7ba6ca108d95fdec82af8bc2da7dbcb6f177 | e38a0769b7a25440ed9b9d8293dd9236b9c62420157553aaa5158a9b51d28059 |
| 14-plugins | 1440 | dark | `14-plugins-dark-1440.png` | 3d370a6627b2a3a9fd7f59c0196554182b32913ac64d88fdd7b8007580339134 | edfb84ce5a0bf0ad7b9c4f244f9f90a3cf815b10206a9c7bb16835cd5116818b |
| 14-plugins | 1440 | light | `14-plugins-light-1440.png` | ff9c7f378c18373171b0a0df671a297c95bbb9e75f89bff5872150c70015667a | 714621f536fc36fc9476c1b8193438d712747062cc0b7fad06b2fbb6767aae0f |
| 15-documents | 1440 | dark | `15-documents-dark-1440.png` | 11b151351cf546ab4c1e44e3e99f87997a2f9b915d2e904d1096a1da3a327eec | a0f68fe14cb4e9f1d8de0fd6d27856ada140cbe9a077389dc3081a5a2ffbeb50 |
| 15-documents | 1440 | light | `15-documents-light-1440.png` | d0086f1deade1df390e2d85b3a2b4a9b7ac4887f658642c1aa9b3b52f3cc1dfc | a5187481c52e0527465294afe86f7e4aab48fc18ec5ed9c2507b6a89574b08c8 |
| 16-reports | 1440 | dark | `16-reports-dark-1440.png` | 59f8afc6037d832523172722c96afaec62a026798eec0b8578dfe1d0476531c9 | d4e11b22d6ea17acd36262f86de48228344308e01028605074f94427d8419ac5 |
| 16-reports | 1440 | light | `16-reports-light-1440.png` | 46b769abe51ab853e380e02a4ca32bb85a9a26b7f8586b64560e018b2f104470 | 0f4fdbba813cb7c614a3feefaa7d95bf85f3822baf5eb3c167b32640d24c1a23 |
| 17-people | 1440 | dark | `17-people-dark-1440.png` | a8e40c61a02320344a68cbb79b8ca4153756daba7e2480dff1eb2cbee7acd1f5 | a92fdfcb8a9c3f1d05dce04fe8d54e4429eb7d0b41c0c8366405ce80b6d0660e |
| 17-people | 1440 | light | `17-people-light-1440.png` | 4c16cdfffdf890e24d18b7f12bb52a736abd066d62974a9b1083dd5b7ab964a8 | bab5e1903b5918eb6bd7ec2a421c5bd468cb61cf35899c4b98adc5e0cc85156e |
| 18-settings-orgs | 1440 | dark | `18-settings-orgs-dark-1440.png` | 2fd1ba0e256cd98c465cbf7d5df14d440949707527731effa477fcbdd89340b0 | 066e5cd9173711d4071ca184f62a7d7ffb94544918873ff9d3121dcbcbade546 |
| 18-settings-orgs | 1440 | light | `18-settings-orgs-light-1440.png` | 213cb11cbe371d22222cac07c1f360d794ee94071773d38e0ac292d1198236de | 2e383f9bd185867cc177c80c43e2cb47d85d61305525026eb2063372812e976c |
| 19-settings | 1440 | dark | `19-settings-dark-1440.png` | 2064065a16b3f7278ff2c262d9dc52d1a1e1c529534c839852ae302dcd5b5fc8 | dfdbcebd2c3e156d8101de53938e1837aefcf48335544b9fb8358956c4aa3a96 |
| 19-settings | 1440 | light | `19-settings-light-1440.png` | af4ae02a4ec4895880d5e355c319ab39fe95f57f2ea597d0d3de91a839f36c5d | d08e655085e3cf8c27a880d899b8eef21794d6a78ccab2253dfb05a4dcdf33dd |
| 20-consent-modal | 1440 | dark | `20-consent-modal-dark-1440.png` | — (전에는 없음) | 0db4f085f96303eff245f27b63c97616bec05804cd0d6447b3dc128064f1ecf4 |
| 20-consent-modal | 1440 | light | `20-consent-modal-light-1440.png` | — (전에는 없음) | 50bb9c981a4d61cf3da807790116aef3b60633d69fb436678b8d821a4c468e52 |
| 21-preview-modal | 1440 | dark | `21-preview-modal-dark-1440.png` | — (전에는 없음) | 31528cba8961492f50d3e32bfd4246a02f92247bf25cfa929465ae482e69bb61 |
| 21-preview-modal | 1440 | light | `21-preview-modal-light-1440.png` | — (전에는 없음) | 8c7b6182067284fb05503ad6e2b7f2ac4adc9b331062fd0229a68f5ee5196939 |

## Assumptions & Open Questions

- 19곳 목록은 mockups.md 0.1이 정한 것이다(스타일 가이드의 "17개 화면"을 경로 15개 + 인텐트 상세 탭 다섯으로 읽음).
