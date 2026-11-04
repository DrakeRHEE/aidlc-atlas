// Markdown text escape (BR63.2, NFR2.43). One ordered rule for every text that comes from the
// records (organization names, header values from the records): (1) each backslash becomes
// two, (2) every Markdown syntax character gets a backslash in front, (3) each run of CR / LF
// becomes one space, and (4) a WORD JOINER (U+2060, invisible) after every ':' and '@' and
// between 'www' and a following dot. Step 4 was added in Code Generation: GFM turns bare
// addresses (https://..., www...., name@host) into links after the escapes are resolved, so
// backslashes alone cannot stop them (the export test renders the result with the same
// Markdown processor as U4 and found those links). So no link, image, HTML or table cell break
// can appear. App-made values (YYYY-MM-DD dates, time zone names, numbers, screen words) are
// written as they are.

/** Backtick * _ { } [ ] ( ) # + - . ! | < > & ~ (the NFR2.43 list). */
const SYNTAX = /[`*_{}[\]()#+\-.!|<>&~]/g;
const LINE_BREAKS = /[\r\n]+/g;
/** U+2060 WORD JOINER (invisible), written by code point so the source shows it. */
const WORD_JOINER = String.fromCodePoint(0x2060);
/** ':' (scheme://) and '@' (e-mail) of GFM autolink literals. */
const AUTOLINK_MARKS = /[:@]/g;
/** 'www' right before an escaped dot (the www. autolink literal). */
const WWW_DOT = /(www)(?=\\\.)/gi;

export function escapeMarkdownText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(SYNTAX, (c) => `\\${c}`)
    .replace(LINE_BREAKS, ' ')
    .replace(AUTOLINK_MARKS, (c) => `${c}${WORD_JOINER}`)
    .replace(WWW_DOT, `$1${WORD_JOINER}`);
}
