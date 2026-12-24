import React from 'react';
import { Sparkles, CheckCircle2, Clock } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';

export function ModulePlaceholderPage({
  title,
  description,
  milestone,
  apiReady,
  highlights,
}: {
  title: string;
  description: string;
  milestone: string;
  apiReady?: boolean;
  highlights: string[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h1>
            <Badge variant="violet">{milestone}</Badge>
            {apiReady && (
              <Badge variant="emerald">
                <CheckCircle2 className="h-3 w-3" />
                API Ready
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <Card className="p-8">
        <div className="max-w-2xl">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            {apiReady ? (
              <Sparkles className="h-5 w-5" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            {apiReady
              ? 'Backend endpoints are live — ready for full web UI wiring'
              : 'Scheduled in your Creator Desk roadmap'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Planned capabilities for <strong>{title}</strong>:
          </p>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {highlights.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-700"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-500" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
