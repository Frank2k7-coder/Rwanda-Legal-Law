export interface Source {
  article: string;
  gazetteYear: number;
  section?: string;
}

interface SourceCitationProps {
  sources: Source[];
}

export function SourceCitation({ sources }: SourceCitationProps) {
  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 pt-4 border-t border-slate-200">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
        <span>Source Citations</span>
      </div>
      <div className="grid gap-2">
        {sources.map((source, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          >
            <div className="font-semibold">Art. {source.article}</div>
            <div className="text-slate-500">Gazette {source.gazetteYear}</div>
            {source.section && <div className="text-slate-500">{source.section}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
