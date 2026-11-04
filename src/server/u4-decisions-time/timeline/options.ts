// BR26.4: the Options field as a list of choices, the recorded text of each kept as written.
//   '[...]'  -> a JSON array (QUESTION_REPLIED); only string items are kept
//   'a,b,c'  -> split at commas (DECISION_RECORDED)
// A split that leaves an empty piece, or a piece starting with a space (a sentence choice
// with a comma in it, such as 'Yes, keep it'), is not split: the whole text is one choice.

function fromJson(text: string): string[] | null {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

export function parseOptions(raw: string | undefined): string[] {
  if (raw === undefined) return [];
  const text = raw.trim();
  if (text === '') return [];
  if (text.startsWith('[')) {
    const list = fromJson(text);
    if (list !== null) return list;
  }
  const pieces = text.split(',');
  if (pieces.length === 1) return [text];
  const broken = pieces.some((p) => p.trim() === '' || p.startsWith(' ') || p.startsWith('\t'));
  return broken ? [text] : pieces.map((p) => p.trim());
}
