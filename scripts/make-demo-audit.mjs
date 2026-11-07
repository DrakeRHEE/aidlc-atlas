// Demo audit log generator (BR14.1, NFR4.1, NFR9.6).
//   npm run demo:audit        writes demo/workspaces/**/audit/<cloneId>.md
//   npm run demo:audit:check  writes nothing; exits 1 when a committed file differs
// A fixed-seed pseudo random generator makes every run produce the same bytes. People,
// messages and ids are made up; the only e-mail domain used is example.com.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DEMO_ROOT = join(APP_ROOT, 'demo', 'workspaces');
const SEED = 20261029;

/** mulberry32: small deterministic PRNG. */
function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (rand, length) =>
  Array.from({ length }, () => Math.floor(rand() * 16).toString(16)).join('');

/** Stage plans per demo intent (functional-spec.md section 6). */
export const DEMO_INTENTS = [
  {
    workspace: 'orders',
    space: 'default',
    dirName: '261015-checkout-redesign',
    scope: 'feature',
    start: '2026-10-15T01:20:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 2, review: true },
          { name: 'scope-definition', questions: 1 },
          { name: 'reverse-engineering', questions: 1, review: true },
          { name: 'requirements-analysis', questions: 2, review: true, open: 'awaiting' },
        ],
      },
    ],
  },
  {
    workspace: 'orders',
    space: 'default',
    dirName: '260902-order-history-export',
    scope: 'mvp',
    start: '2026-09-02T05:10:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'reverse-engineering', questions: 1 },
          { name: 'requirements-analysis', questions: 2, review: true, rejectOnce: true },
          { name: 'user-stories', questions: 1, review: true },
          { name: 'functional-design', questions: 1 },
          { name: 'code-generation', questions: 1, review: true },
          { name: 'build-and-test', questions: 0 },
        ],
      },
    ],
  },
  {
    workspace: 'orders',
    space: 'payments',
    dirName: '261020-refund-automation',
    scope: 'feature',
    start: '2026-10-20T08:45:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'reverse-engineering', questions: 1 },
          { name: 'requirements-analysis', questions: 2, review: true },
        ],
      },
      {
        startOffsetHours: 30,
        stages: [
          { name: 'user-stories', questions: 1, review: true },
          { name: 'functional-design', questions: 1 },
          { name: 'nfr-requirements', questions: 1 },
          { name: 'code-generation', questions: 1, open: 'in-progress' },
        ],
      },
    ],
  },
  {
    workspace: 'insights',
    space: 'default',
    dirName: '260810-usage-metrics-pipeline',
    scope: 'mvp',
    start: '2026-08-10T00:30:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'feasibility', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'practices-discovery', questions: 1 },
          { name: 'requirements-analysis', questions: 1, review: true },
          { name: 'user-stories', questions: 1 },
          { name: 'functional-design', questions: 1 },
          { name: 'code-generation', questions: 1, review: true },
          { name: 'build-and-test', questions: 0 },
        ],
      },
    ],
  },
  {
    // A harness that records no cost fields (imitates Kiro): U5 shows "no data".
    workspace: 'insights',
    space: 'default',
    dirName: '261025-weekly-digest',
    scope: 'feature',
    start: '2026-10-25T06:00:00Z',
    costs: false,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'reverse-engineering', questions: 1 },
          { name: 'practices-discovery', questions: 1 },
          { name: 'user-stories', questions: 1, open: 'in-progress' },
        ],
      },
    ],
  },
  {
    workspace: 'sandbox',
    space: 'default',
    dirName: '261028-prompt-playground',
    scope: 'poc',
    start: '2026-10-28T03:15:00Z',
    costs: true,
    clones: [{ stages: [{ name: 'intent-capture', questions: 1, open: 'in-progress' }] }],
  },
  // U7 (BR54.1): the Kiro workspace billing. Appended after sandbox because every intent and
  // clone shares one random stream in this order, so the files above stay byte for byte the
  // same. Kiro records no cost fields (costs false).
  {
    workspace: 'billing',
    space: 'default',
    dirName: '260918-invoice-pdf-export',
    scope: 'mvp',
    start: '2026-09-18T02:00:00Z',
    costs: false,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'requirements-analysis', questions: 2, review: true },
          { name: 'user-stories', questions: 1 },
          { name: 'functional-design', questions: 1 },
          { name: 'code-generation', questions: 1, review: true },
          { name: 'build-and-test', questions: 0 },
        ],
      },
    ],
  },
  {
    workspace: 'billing',
    space: 'default',
    dirName: '261021-tax-rule-update',
    scope: 'feature',
    start: '2026-10-21T04:30:00Z',
    costs: false,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          { name: 'requirements-analysis', questions: 1, open: 'in-progress' },
        ],
      },
    ],
  },
  // U8 (BR68.3): a sample intent finished in October, with a NOT-READY review, finding
  // severities and one change request. Appended at the very end (after billing) so every file
  // above keeps its bytes; only this item uses the optional fields `reviewVerdicts` (verdicts
  // in order) and `findings` (severities of the approval's finding dispositions). The second
  // clone starts about 17.5 days later, so the intent ends around 2026-10-24.
  {
    workspace: 'insights',
    space: 'default',
    dirName: '261006-dashboard-filters',
    scope: 'feature',
    start: '2026-10-06T01:00:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'scope-definition', questions: 1 },
          {
            name: 'requirements-analysis',
            questions: 2,
            review: true,
            reviewVerdicts: ['NOT-READY', 'READY'],
            findings: ['Major', 'Minor', 'Minor'],
          },
        ],
      },
      {
        startOffsetHours: 420,
        stages: [
          { name: 'user-stories', questions: 1, review: true, rejectOnce: true },
          { name: 'functional-design', questions: 1 },
          { name: 'code-generation', questions: 1, review: true },
          { name: 'build-and-test', questions: 0 },
        ],
      },
    ],
  },
  // U15 (BR114.3): the studio intent of the plugin samples. Appended at the very end (after
  // insights/261006-dashboard-filters) so every file above keeps its bytes. It runs the plugin
  // stage prd-doc-generate, has NOTHING for prd-doc-review (planned in the state checklist
  // only) and runs qa-pack-smoke-check, a stage of a removed plugin that no graph node has.
  {
    workspace: 'studio',
    space: 'default',
    dirName: '261103-prd-pilot',
    scope: 'feature',
    start: '2026-11-03T01:00:00Z',
    costs: true,
    clones: [
      {
        stages: [
          { name: 'intent-capture', questions: 1 },
          { name: 'requirements-analysis', questions: 1, review: true },
          { name: 'qa-pack-smoke-check', questions: 0 },
          { name: 'code-generation', questions: 1 },
          { name: 'prd-doc-generate', questions: 1 },
        ],
      },
    ],
  },
];

const TITLES = {
  WORKFLOW_STARTED: 'Workflow Start',
  STAGE_STARTED: 'Stage Start',
  ARTIFACT_CREATED: 'Artifact Created',
  DECISION_RECORDED: 'Decision Recorded',
  QUESTION_REPLIED: 'Question Replied',
  QUESTION_ANSWERED: 'Question Answered',
  HUMAN_TURN: 'Human Turn',
  REVIEW_REQUESTED: 'Review Requested',
  SUBAGENT_DISPATCHED: 'Subagent Dispatched',
  SUBAGENT_COMPLETED: 'Subagent Completed',
  REVIEW_COMPLETED: 'Review Completed',
  STAGE_AWAITING_APPROVAL: 'Stage Awaiting Approval',
  GATE_APPROVED: 'Gate Approved',
  GATE_REJECTED: 'Gate Rejected',
  STAGE_REVISING: 'Stage Revising',
  STAGE_COMPLETED: 'Stage Completion',
};

const REPLIES = ['A', 'B', 'A', 'C', 'B'];
const FEEDBACK = [
  '내보내기 형식에 CSV 말고 엑셀도 넣어 주세요.\\n기간 선택은 최대 1년으로 제한합시다.',
];

function entry(event, timestamp, fields) {
  const lines = [`## ${TITLES[event]}`, `**Timestamp**: ${timestamp}`, `**Event**: ${event}`];
  for (const [name, value] of Object.entries(fields)) lines.push(`**${name}**: ${value}`);
  return `${lines.join('\n')}\n\n---\n\n`;
}

/** Builds one clone's audit file text. */
function cloneText(intent, clone, rand) {
  const out = ['# AI-DLC Audit Log\n\n'];
  let time = Date.parse(intent.start) + (clone.startOffsetHours ?? 0) * 3_600_000;
  const tick = (minMinutes, maxMinutes) => {
    time += Math.round((minMinutes + rand() * (maxMinutes - minMinutes)) * 60) * 1000;
    return new Date(time).toISOString().replace('.000Z', 'Z');
  };
  const add = (event, fields, gap = [1, 6]) => out.push(entry(event, tick(...gap), fields));
  const msg = () => hex(rand, 8);
  if (!clone.startOffsetHours) {
    add(
      'WORKFLOW_STARTED',
      { Scope: intent.scope, Request: '(데모) 지어낸 요청 문장입니다' },
      [0, 0],
    );
  }
  for (const stage of clone.stages) {
    const s = { Stage: stage.name };
    add('STAGE_STARTED', { ...s, Agent: 'aidlc-product-agent' }, [5, 40]);
    add('ARTIFACT_CREATED', { Tool: 'Write', File: `<project-dir>/${stage.name}-questions.md` });
    for (let q = 1; q <= stage.questions; q += 1) {
      const reply = REPLIES[Math.floor(rand() * REPLIES.length)];
      add('DECISION_RECORDED', { ...s, Decision: `${stage.name} 질문 ${q}`, Options: 'A,B,C' });
      add(
        'QUESTION_REPLIED',
        {
          Question: `(데모) ${stage.name} 단계의 질문 ${q}에 어떻게 답하시겠어요?`,
          Reply: reply,
          Options: '["A","B","C"]',
        },
        [2, 30],
      );
      add('QUESTION_ANSWERED', {
        ...s,
        Details: reply,
        'Person Reply': reply,
        'Message Id': msg(),
      });
    }
    const review = (iteration, verdict = 'READY') => {
      add('REVIEW_REQUESTED', {
        ...s,
        Reviewer: 'aidlc-product-lead-agent',
        Iteration: String(iteration),
      });
      add('SUBAGENT_DISPATCHED', { 'Agent Type': 'aidlc-product-lead-agent' });
      add('SUBAGENT_COMPLETED', { 'Agent Type': 'aidlc-product-lead-agent' }, [2, 8]);
      add('REVIEW_COMPLETED', {
        ...s,
        Reviewer: 'aidlc-product-lead-agent',
        Iteration: String(iteration),
        Verdict: verdict,
      });
    };
    // U8: `reviewVerdicts` (one review per verdict); items without it review once, READY.
    const verdicts = stage.reviewVerdicts ?? (stage.review ? ['READY'] : []);
    verdicts.forEach((verdict, i) => review(i + 1, verdict));
    if (stage.open === 'in-progress') continue;
    add('STAGE_AWAITING_APPROVAL', { ...s, 'Open Decisions': '0' });
    if (stage.open === 'awaiting') continue;
    add('HUMAN_TURN', { Details: '(데모) 사람 차례' }, [10, 90]);
    if (stage.rejectOnce) {
      const feedback = FEEDBACK[0];
      add('GATE_REJECTED', { ...s, Feedback: feedback, 'Message Id': msg() });
      add('STAGE_REVISING', { ...s, 'Revision count': '1', Feedback: feedback });
      review(stage.reviewVerdicts ? verdicts.length + 1 : 2);
      add('STAGE_AWAITING_APPROVAL', { ...s, 'Open Decisions': '0' }, [20, 120]);
    }
    const approval = {
      ...s,
      'User Input': 'Approve',
      'Person Reply': 'Approve',
      'Message Id': msg(),
    };
    if (stage.findings) {
      // U8: one disposition per severity, with the severity text the U4 reader keeps.
      approval['Review Finding Dispositions'] = JSON.stringify({
        version: 1,
        dispositions: stage.findings.map((severity, i) => ({
          id: `R-${String(i + 1).padStart(2, '0')}`,
          disposition: 'accepted-risk',
          severity,
          note: '(데모) 다음 단계에서 다룸',
        })),
      });
    } else if (stage.review) {
      approval['Review Finding Dispositions'] = JSON.stringify({
        version: 1,
        dispositions: [
          { id: 'R-01', disposition: 'accepted-risk', note: '(데모) 다음 단계에서 다룸' },
        ],
      });
    }
    add('GATE_APPROVED', approval, [5, 60]);
    const done = { ...s, Details: `Stage ${stage.name} approved by gate` };
    if (intent.costs) {
      const cost = (1 + rand() * 6).toFixed(2);
      const sub = (Number(cost) * 0.2).toFixed(2);
      const main = (Number(cost) - Number(sub)).toFixed(2);
      Object.assign(done, {
        'Tokens In': String(20 + Math.floor(rand() * 200)),
        'Tokens Out': String(10_000 + Math.floor(rand() * 50_000)),
        'Cache Read': String(1_000_000 + Math.floor(rand() * 9_000_000)),
        'Cache Write': String(100_000 + Math.floor(rand() * 300_000)),
        'Cost USD': cost,
        'By Model': `opus-5-5=${main}; sonnet-5-5=${sub}`,
        'By Agent': `main=${main}; aidlc-product-lead-agent=${sub}`,
      });
    }
    add('STAGE_COMPLETED', done, [0, 1]);
  }
  return out.join('');
}

/** All demo audit files: workspace-relative path under demo/workspaces -> text. */
export function generateDemoAudit() {
  const rand = makeRandom(SEED);
  const files = new Map();
  for (const intent of DEMO_INTENTS) {
    for (const clone of intent.clones) {
      const cloneId = `${hex(rand, 12)}-${hex(rand, 12)}`;
      const rel = join(
        intent.workspace,
        'aidlc',
        'spaces',
        intent.space,
        'intents',
        intent.dirName,
        'audit',
        `${cloneId}.md`,
      );
      files.set(rel.split('\\').join('/'), cloneText(intent, clone, rand));
    }
  }
  return files;
}

function listAuditFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (dirname(full).endsWith(`${'/'}audit`) && e.name.endsWith('.md')) {
        out.push(relative(root, full).split('\\').join('/'));
      }
    }
  };
  if (existsSync(root)) walk(root);
  return out.sort();
}

/** Compares generated files with the committed ones; returns the differences. */
export function checkDemoAudit(root = DEMO_ROOT) {
  const files = generateDemoAudit();
  const problems = [];
  for (const [rel, text] of files) {
    const path = join(root, rel);
    if (!existsSync(path)) problems.push(`missing: ${rel}`);
    else if (readFileSync(path, 'utf8') !== text) problems.push(`differs: ${rel}`);
  }
  for (const rel of listAuditFiles(root)) {
    if (!files.has(rel)) problems.push(`not generated: ${rel}`);
  }
  return problems;
}

function main() {
  if (process.argv.includes('--check')) {
    const problems = checkDemoAudit();
    if (problems.length > 0) {
      console.error(`demo audit logs differ from the generator (run npm run demo:audit):`);
      for (const p of problems) console.error(`  ${p}`);
      process.exitCode = 1;
      return;
    }
    console.log('demo audit logs match the generator');
    return;
  }
  for (const [rel, text] of generateDemoAudit()) {
    const path = join(DEMO_ROOT, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`wrote demo/workspaces/${rel}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
