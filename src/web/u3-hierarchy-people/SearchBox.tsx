// Top-bar search (W16; BR22.1-BR22.3, NFR1.26, NFR7.6). Cloudscape Autosuggest gives the
// combobox/listbox pattern (arrows move, Enter opens, Esc closes). The screen controls value
// and options; filteringType="manual" keeps every hit the server returned (people found by
// e-mail only stay visible). Requests start 200 ms after the last keystroke; the previous
// request is aborted and late answers are dropped by their request number.
import Autosuggest, { type AutosuggestProps } from '@cloudscape-design/components/autosuggest';
import { useEffect, useRef, useState } from 'react';
import { SEARCH_KINDS, type SearchHit } from '../../shared/contracts/index.ts';
import { ApiAbortedError } from '../api/client.ts';
import { useT } from '../app-shell/messages.ts';
import { navigate } from '../app-shell/router.ts';
import { searchHits } from './api.ts';
import { hitHref } from './paths.ts';
import { NumberSlot } from './slots.tsx';
import './u3.css';

export const SEARCH_DELAY_MS = 200;

type Status = AutosuggestProps.StatusType;

const optionValue = (hit: SearchHit): string => `${hit.kind}:${hit.key}`;

export function SearchBox() {
  const t = useT();
  const [value, setValue] = useState('');
  const [hits, setHits] = useState<readonly SearchHit[]>([]);
  const [status, setStatus] = useState<Status>('pending');
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPending = (): void => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    controller.current?.abort();
    controller.current = null;
  };
  // Leaving the screen stops the waiting timer and the request in flight.
  useEffect(() => {
    const timers = timer;
    const requests = controller;
    return () => {
      if (timers.current !== null) clearTimeout(timers.current);
      requests.current?.abort();
    };
  }, []);

  const run = (query: string): void => {
    const number = ++sequence.current;
    const abort = new AbortController();
    controller.current = abort;
    searchHits(query, abort.signal).then(
      (res) => {
        if (number !== sequence.current) return;
        setHits(res.data);
        setStatus('finished');
      },
      (err: unknown) => {
        if (number !== sequence.current || err instanceof ApiAbortedError) return;
        setHits([]);
        setStatus('error');
      },
    );
  };

  const onChange = (next: string): void => {
    setValue(next);
    cancelPending();
    sequence.current += 1; // answers of earlier words are dropped
    if (next.trim() === '') {
      setHits([]);
      setStatus('pending');
      return;
    }
    setStatus('loading');
    timer.current = setTimeout(() => run(next.trim()), SEARCH_DELAY_MS);
  };

  const open = (selected: string): void => {
    const hit = hits.find((h) => optionValue(h) === selected) ?? hits[0];
    if (!hit) return;
    cancelPending();
    setValue('');
    setHits([]);
    setStatus('pending');
    navigate(hitHref(hit));
  };

  const options: AutosuggestProps.OptionGroup[] = SEARCH_KINDS.map((kind) => ({
    label: t(`u3.search.kind.${kind}`),
    options: hits
      .filter((h) => h.kind === kind)
      .map((h) => ({
        value: optionValue(h),
        label: h.label,
        ...(h.context ? { description: h.context } : {}),
      })),
  })).filter((group) => group.options.length > 0);

  return (
    <div className="u3-search" data-testid="u3-search">
      <Autosuggest
        value={value}
        onChange={({ detail }) => onChange(detail.value)}
        onSelect={({ detail }) => open(detail.value)}
        options={options}
        filteringType="manual"
        statusType={status}
        loadingText={t('u3.search.loading')}
        errorText={t('u3.search.error')}
        // Autosuggest shows `empty` only for an empty input; "no results" for a typed word
        // is the finished text of an answer without hits (NFR10.5).
        finishedText={status === 'finished' && hits.length === 0 ? t('u3.search.empty') : undefined}
        enteredTextLabel={(text) => t('u3.search.entered', { value: text })}
        placeholder={t('u3.search.placeholder')}
        ariaLabel={t('u3.search.ariaLabel')}
        expandToViewport
      />
      <NumberSlot id="search.footer.decisionSearch" context={{ q: value }} />
    </div>
  );
}
