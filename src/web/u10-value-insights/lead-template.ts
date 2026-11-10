// U24 lead sentence (BR221.1-BR221.2, BR221.3; AC3.1.x, AC3.2.x, AC3.3.1; NFR9.241). Pure: no
// LLM, no calculation - the C40 lead fragments the server marked available are put into ko / en
// templates in a fixed order (period -> people -> completed -> involvement -> cost ->
// decisions), every key figure is a strong piece, and the period is always "최근 8주" (the
// hero's window, mockup Q4 A). The overstatement guard follows the server notes only:
//   full-trace    -> "결정 N건 전부 추적 가능"
//   partial-trace -> "결정 N건 · 추적률 p%", p = the SAME answer's assurance decision-trace pct
//                    (half-up integer, the card's wording - FD review R-02); without that item
//                    the rate part is left out ("결정 N건")
//   cost-caveat   -> the cost piece gains "(일부 인텐트 비용 정보 없음)"
// No fragment left gives an empty result: the block is not drawn at all (AC3.2.5).
import {
  COST_CURRENCY,
  LEAD_FRAGMENT_KEYS,
  type AssuranceFacts,
  type LeadFacts,
  type LeadFragment,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { Lang } from '../app-shell/registry.ts';
import { moneyWhole } from '../app-shell/visual/index.ts';
import { countText, oneDecimalText, pctText } from './insights-view.ts';

/** One run of the sentence; `strong` runs are the key figures (<strong>). */
export interface LeadPiece {
  readonly text: string;
  readonly strong: boolean;
}

const SEPARATOR = ' · ';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * A message template as pieces: the text between the {name} places is plain, each filled place
 * is strong. A place without a value stays as written (plain), like formatMessage.
 */
export function templatePieces(
  template: string,
  params: Readonly<Record<string, string>>,
): LeadPiece[] {
  const pieces: LeadPiece[] = [];
  let last = 0;
  for (const match of template.matchAll(/\{(\w+)\}/g)) {
    const name = match[1] ?? '';
    const at = match.index;
    if (at > last) pieces.push({ text: template.slice(last, at), strong: false });
    const filled = Object.hasOwn(params, name);
    pieces.push({ text: filled ? (params[name] ?? '') : match[0], strong: filled });
    last = at + match[0].length;
  }
  if (last < template.length) pieces.push({ text: template.slice(last), strong: false });
  return pieces;
}

/** `t` gives the raw template, so each fragment can split it into plain and strong pieces. */
interface Context {
  readonly template: (key: string) => string;
  readonly lang: Lang;
  readonly decisionTracePct: number | null;
}

const countKey = (base: string, value: number): string => (value === 1 ? `${base}One` : base);

function decisionPieces(raw: number, note: LeadFragment['note'], ctx: Context): LeadPiece[] {
  const value = countText(raw, ctx.lang);
  if (note === 'full-trace') {
    return templatePieces(ctx.template('u10.value.lead.fullTrace'), { value });
  }
  if (note === 'partial-trace' && ctx.decisionTracePct !== null) {
    return templatePieces(ctx.template('u10.value.lead.partialTrace'), {
      value,
      pct: pctText(ctx.decisionTracePct, ctx.lang),
    });
  }
  return templatePieces(ctx.template('u10.value.lead.decisions'), { value });
}

/** The pieces of one available fragment, or null when its raw value cannot be shown. */
function fragmentPieces(fragment: LeadFragment, ctx: Context): LeadPiece[] | null {
  const raw = fragment.raw;
  if (!isNumber(raw)) return null;
  const { lang, template } = ctx;
  switch (fragment.key) {
    case 'people':
      return templatePieces(template(countKey('u10.value.lead.people', raw)), {
        value: countText(raw, lang),
      });
    case 'completed':
      return templatePieces(template(countKey('u10.value.lead.completed', raw)), {
        value: countText(raw, lang),
      });
    case 'involvement':
      return templatePieces(template('u10.value.lead.involvement'), {
        value: oneDecimalText(raw, lang),
      });
    case 'cost': {
      // BR221.3: whole money, cents dropped (U22 moneyWhole); '' means it cannot be shown.
      const money = moneyWhole(raw, COST_CURRENCY);
      if (money === '') return null;
      // The amount alone, the same in both languages (no message - the entry share).
      const pieces = templatePieces('{value}', { value: money });
      if (fragment.note !== 'cost-caveat') return pieces;
      return [...pieces, { text: ` ${template('u10.value.lead.costCaveat')}`, strong: false }];
    }
    case 'decisions':
      return decisionPieces(raw, fragment.note, ctx);
  }
}

/** FD review R-02: the decision-trace pct of the same answer, or null when it does not hold. */
function decisionTracePct(assurance: AssuranceFacts | undefined): number | null {
  const items = Array.isArray(assurance?.items) ? assurance.items : [];
  const item = items.find((i) => i?.key === 'decision-trace');
  return item?.available === true && isNumber(item.pct) ? item.pct : null;
}

/**
 * BR221.1-BR221.2: the lead sentence as pieces - "최근 8주:" then each available fragment in
 * the fixed order, joined by " · ". An empty array means no fragment holds: draw nothing.
 * `t` is the screen's translate function (the raw template is read through it unfilled).
 */
export function leadSentence(
  lead: LeadFacts | undefined,
  assurance: AssuranceFacts | undefined,
  t: Translate,
  lang: Lang,
): LeadPiece[] {
  const fragments = Array.isArray(lead?.fragments) ? lead.fragments : [];
  const ctx: Context = {
    template: (key) => t(key),
    lang,
    decisionTracePct: decisionTracePct(assurance),
  };
  const parts: LeadPiece[][] = [];
  for (const key of LEAD_FRAGMENT_KEYS) {
    // The first fragment of each key counts; an unknown key is never drawn.
    const fragment = fragments.find((f) => f?.key === key);
    if (fragment?.available !== true) continue;
    const pieces = fragmentPieces(fragment, ctx);
    if (pieces !== null) parts.push(pieces);
  }
  if (parts.length === 0) return [];
  const sentence: LeadPiece[] = [{ text: `${t('u10.value.lead.period')} `, strong: false }];
  parts.forEach((pieces, index) => {
    if (index > 0) sentence.push({ text: SEPARATOR, strong: false });
    sentence.push(...pieces);
  });
  return sentence;
}

/** The sentence as one plain string (screen reader checks and tests). */
export function leadText(pieces: readonly LeadPiece[]): string {
  return pieces.map((p) => p.text).join('');
}
