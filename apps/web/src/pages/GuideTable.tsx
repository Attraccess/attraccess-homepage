/** Two-column table of the guide: what to record, and why. */
export function GuideTable({ head, rows }: { head: readonly [string, string]; rows: readonly (readonly [string, string])[] }) {
  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-border">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-surface-secondary text-muted">
          <tr>
            <th scope="col" className="w-2/5 px-4 py-3 font-medium">
              {head[0]}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {head[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([entry, reason]) => (
            <tr key={entry} className="border-t border-border align-top">
              <th scope="row" className="px-4 py-3 font-medium">
                {entry}
              </th>
              <td className="px-4 py-3 text-muted">{reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A blank record to copy. */
export function GuideTemplate({ label, children }: { label: string; children: string }) {
  return (
    <pre role="region" aria-label={label} className="my-5 break-inside-avoid whitespace-pre-wrap rounded-2xl border border-border bg-surface-secondary p-5 font-mono text-sm leading-relaxed">
      {children}
    </pre>
  );
}
