import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { formatEnum } from '@/lib/format';
import type { Candidate } from '@/lib/types';
import { useCandidates, useMoveCandidate } from './api';
import { stages } from './stages';

interface PipelineBoardProps {
  jobId: string;
  onEdit: (candidate: Candidate) => void;
  /** Omitted for people who may not delete candidates. */
  onDelete?: (candidate: Candidate) => void;
}

/** One column per hiring stage; each card's menu moves it along. */
export function PipelineBoard({ jobId, onEdit, onDelete }: PipelineBoardProps) {
  const candidates = useCandidates();
  const move = useMoveCandidate();
  if (candidates.error && !candidates.data) return <ErrorState error={candidates.error} onRetry={candidates.refetch} />;
  const visible = candidates.data?.filter((candidate) => !jobId || candidate.jobOpeningId === Number(jobId));

  return (
    <div className="-mx-4 relative overflow-x-auto px-4 pb-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8" tabIndex={0} role="region" aria-label="Hiring pipeline" data-testid="candidate-board">
      <div className="grid min-w-[1080px] grid-cols-6 gap-3">
        {stages.map((stage) => {
          const cards = visible?.filter((candidate) => candidate.stage === stage);
          return (
            <section key={stage} className="flex min-h-[260px] flex-col rounded-card bg-foreground/[0.045] p-2">
              <h2 className="flex items-center justify-between px-2 pb-2 pt-1 text-[13px] font-semibold">
                {formatEnum(stage)}
                <span className="numeric text-muted">{cards?.length ?? ''}</span>
              </h2>
              <ul className="space-y-2">
                {!cards && <Skeleton className="h-24" />}
                {cards?.map((candidate) => (
                  <li key={candidate.id} className="rounded-control border bg-surface p-3" data-testid="candidate-card">
                    <div className="flex items-start justify-between gap-1">
                      <button type="button" className="min-w-0 break-words text-left font-semibold hover:text-primary" onClick={() => onEdit(candidate)}>
                        {candidate.fullName}
                      </button>
                      <div className="-mr-2 -mt-2">
                        <RowMenu label={`Actions for ${candidate.fullName}`}>
                          {stages
                            .filter((target) => target !== stage)
                            .map((target) => (
                              <MenuItem key={target} icon={ArrowRight} onSelect={() => move.mutate({ id: candidate.id, stage: target })}>
                                Move to {formatEnum(target).toLowerCase()}
                              </MenuItem>
                            ))}
                          <div className="my-1 border-t" />
                          <MenuItem icon={Pencil} onSelect={() => onEdit(candidate)}>
                            Edit
                          </MenuItem>
                          {onDelete && (
                            <MenuItem icon={Trash2} danger onSelect={() => onDelete(candidate)}>
                              Delete
                            </MenuItem>
                          )}
                        </RowMenu>
                      </div>
                    </div>
                    <p className="text-[13px] leading-5 text-muted">{candidate.jobOpening.title}</p>
                    {candidate.notes && <p className="mt-2 line-clamp-2 break-words border-t pt-2 text-[13px] leading-5">{candidate.notes}</p>}
                  </li>
                ))}
                {cards?.length === 0 && <li className="px-2 py-3 text-[13px] text-muted">Nobody here</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
