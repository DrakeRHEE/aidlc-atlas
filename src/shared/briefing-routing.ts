// U36 recipient routing (functional-design rules.md BR363.1, AC4.1.4; C53 recipient). Pure and
// import-free: the server's consent rules (the settings GET recipient) and the lazy consent modal
// (the recipient of a draft that is not saved yet) read the same judgement, so the screen never
// says "one Region" where the server would not.
//   - `global.` -> global: the request goes to the Region's endpoint, AWS may process it anywhere;
//   - `anthropic.` with no inference profile prefix -> single: processed in that Region;
//   - any other prefix (us., eu., apac., jp., au., ca., us-gov. and prefixes the app does not
//     know) -> geography: processed in several Regions of that geography. An unknown prefix is
//     never read as one Region.
import type { BriefingRouting } from './contracts/index.ts';

/** BR363.1: the routing a model id names. */
export function routingOf(modelId: string): BriefingRouting {
  if (modelId.startsWith('global.')) return 'global';
  if (modelId.startsWith('anthropic.')) return 'single';
  return 'geography';
}

/** BR363.1: the prefix of a geography profile (`us` of `us.anthropic...`); '' when there is none. */
export function routingPrefixOf(modelId: string): string {
  const dot = modelId.indexOf('.');
  return dot <= 0 ? '' : modelId.slice(0, dot);
}
