import { codeToHtml } from 'shiki';
import { findLine, isFocused, readSourceFile, sliceLines, type LineRange } from '@/lib/docs/codeSnippet';

/** A span of a file given by text, not line numbers: from the first line containing `start` to the next one containing `end`. */
export type Anchor = { start: string; end?: string };

/** Lines (1-based, inclusive) an anchor covers. `after` skips ahead, to find a later copy of the same text. */
function resolve(source: string, anchor: Anchor, after = 1): LineRange {
  const from = findLine(source, anchor.start, after);
  return [from, anchor.end ? findLine(source, anchor.end, from) : from];
}

/**
 * A highlighted slice of one of this repo's real source files (Server Component: Shiki runs on the
 * server, so the browser gets finished HTML and no highlighting JavaScript).
 *
 * `show` is the visible slice and `focus` the parts to draw attention to: those lines get a highlight
 * bar and the rest are dimmed. Both are found by their text (see Anchor), so the docs follow the code
 * when lines move. Line numbers shown are the file's real ones.
 */
export default async function CodeFile({
  file,
  show,
  focus = [],
}: {
  file: string;
  show: Anchor;
  focus?: readonly Anchor[];
}) {
  const source = readSourceFile(file);
  const [from, to] = resolve(source, show);
  const focusRanges = focus.map((f) => resolve(source, f, from));
  const code = sliceLines(source, from, to);

  const html = await codeToHtml(code, {
    lang: file.endsWith('.ts') ? 'ts' : 'tsx',
    theme: 'github-dark',
    transformers: [
      {
        pre(node) {
          // Shiki's inline background would fight the panel styling.
          delete node.properties.style;
        },
        line(node, index) {
          const n = from + index - 1;
          node.properties['data-line'] = n;
          node.properties['data-state'] =
            focusRanges.length === 0 ? 'plain' : isFocused(n, focusRanges) ? 'focus' : 'dim';
        },
      },
    ],
  });

  return (
    <figure className="docs-code overflow-hidden rounded-xl bg-[#0d1117] text-sm shadow-lg ring-1 ring-white/10">
      <figcaption className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-xs text-slate-300">
        <span>{file}</span>
        <span className="text-slate-500">
          lines {from}–{to}
        </span>
      </figcaption>
      {/* Trusted HTML: Shiki escapes the code, which comes from this repo's own allow-listed files. */}
      <div className="overflow-x-auto py-3" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
}
