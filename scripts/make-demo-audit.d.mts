// Types for scripts/make-demo-audit.mjs (used by tests/u2-ingestion/server/demo-audit.test.ts).
export const APP_ROOT: string;
export const DEMO_ROOT: string;
export interface DemoIntentPlan {
  readonly workspace: string;
  readonly space: string;
  readonly dirName: string;
  readonly scope: string;
  readonly start: string;
  readonly costs: boolean;
  readonly clones: readonly { readonly stages: readonly { readonly name: string }[] }[];
}
export const DEMO_INTENTS: readonly DemoIntentPlan[];
export function generateDemoAudit(): Map<string, string>;
export function checkDemoAudit(root?: string): string[];
