// U35 README section (BR359.1, AC4.3.3; security-design.md SD-6): the section '브리핑(Bedrock)' sits
// after the briefing cache section and before the environment variables, names the one permission
// bedrock:InvokeModel in a three-statement policy, how to make a profile of its own, that the
// default profile is not used, the model access and the invocation logging, and two sources - with
// no 12-digit account number in an ARN and no `"Resource": "*"`.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const readme = readFileSync(join(APP_ROOT, 'README.md'), 'utf8');

describe('U35 README briefing section (BR359.1)', () => {
  it('guides a least-privilege profile with placeholders only', () => {
    const start = readme.indexOf('## 브리핑(Bedrock)');
    const end = readme.indexOf('## 환경 변수');
    expect(start).toBeGreaterThan(readme.indexOf('### 브리핑 캐시와 지우는 법'));
    expect(end).toBeGreaterThan(start);
    const section = readme.slice(start, end);
    const policy = /```json\n([\s\S]*?)```/.exec(section)?.[1] ?? '';
    const parsed = JSON.parse(policy) as { Statement: Array<Record<string, unknown>> };
    const statements = parsed.Statement;
    expect(statements).toHaveLength(3);
    const invokeOnly = statements.every(
      (s) => s.Action === 'bedrock:InvokeModel' && s.Effect === 'Allow',
    );
    expect(invokeOnly).toBe(true);
    expect(statements.map((s) => s.Resource)).toEqual([
      'arn:aws:bedrock:<region>:<account-id>:inference-profile/global.anthropic.claude-opus-5-5',
      'arn:aws:bedrock:<region>::foundation-model/anthropic.claude-opus-5-5',
      'arn:aws:bedrock:::foundation-model/anthropic.claude-opus-5-5',
    ]);
    for (const text of [
      'aws configure --profile',
      'aws configure sso --profile',
      '기본 프로필(`default`)은 쓰지 않는다',
      '모델 접근',
      '호출 로깅',
      'https://docs.aws.amazon.com/',
      'https://docs.claude.com/',
    ]) {
      expect(section).toContain(text);
    }
    expect(readme).not.toMatch(/arn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:[0-9]{12}:/);
    expect(readme).not.toMatch(/"Resource":\s*"\*"/);
  });
});
