import { Crown, Medal, Trophy } from 'lucide-react';
import { HostBadge, type NameMap } from '@/components/matches/MatchCard';
import type { KnockoutRound, Podium } from '@/engine';
import { t, tr } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Match } from '@/types/domain';

function BracketSlot({ id, score, pens, won, names, lost }: { id: string | null; score: number | null; pens: number | null; won: boolean; lost: boolean; names: NameMap }) {
  const p = id ? names.get(id) : null;
  const label = p ? (p.team ? `${p.displayName} — ${p.team}` : p.displayName) : undefined;
  return (
    <div className={cn('flex h-9 items-center justify-between gap-2 px-2.5', won && 'bg-accent/8')} title={label}>
      <span className="flex min-w-0 items-center gap-1">
        <span className={cn('truncate text-sm', !p && 'italic text-subtle', won && 'font-semibold text-fg', lost && 'text-muted')}>{p?.displayName ?? t('TBD')}</span>
        {p?.isHost && <HostBadge compact />}
      </span>
      <span className={cn('shrink-0 font-mono text-sm tabular', won ? 'text-accent' : 'text-muted')}>
        {score ?? ''}{pens !== null && <sup className="ml-0.5 text-[10px]">({pens})</sup>}
      </span>
    </div>
  );
}

function BracketMatch({ m, names, onEdit }: { m: Match; names: NameMap; onEdit?: (m: Match) => void }) {
  const done = m.status === 'completed';
  const body = (
    <>
      <BracketSlot id={m.homeId} score={m.homeScore} pens={m.homePens} names={names} won={done && m.winnerId === m.homeId} lost={done && m.winnerId !== m.homeId} />
      <div className="h-px bg-line" />
      <BracketSlot id={m.awayId} score={m.awayScore} pens={m.awayPens} names={names} won={done && m.winnerId === m.awayId} lost={done && m.winnerId !== m.awayId} />
    </>
  );
  const cls = cn('block w-full overflow-hidden rounded-[var(--radius-control)] border bg-surface text-left', m.status === 'in_progress' ? 'border-info/50' : 'border-line');
  if (onEdit && m.homeId && m.awayId) {
    return <button className={cn(cls, 'hover:border-accent/50')} onClick={() => onEdit(m)} aria-label={t('Edit {home} versus {away}', { home: names.get(m.homeId)?.displayName ?? '', away: names.get(m.awayId)?.displayName ?? '' })}>{body}</button>;
  }
  return <div className={cls}>{body}</div>;
}

/** One column of one half: a cell per bracket position, so the tree stays aligned even with byes. */
function HalfColumn({ r, cells, offset, names, onEdit, side }: { r: KnockoutRound; cells: number; offset: number; names: NameMap; onEdit?: (m: Match) => void; side: 'left' | 'right' }) {
  const bySlot = new Map(r.matches.map((m) => [m.slot, m]));
  return (
    <section className="flex w-48 shrink-0 flex-col" aria-label={`${tr(r.name)} · ${side === 'left' ? t('left half') : t('right half')}`}>
      <h3 className={cn('mb-3 text-xs font-semibold uppercase tracking-wider text-muted', side === 'right' && 'text-right')}>{tr(r.name)}</h3>
      <div className="flex flex-1 flex-col">
        {Array.from({ length: cells }, (_, i) => {
          const m = bySlot.get(offset + i);
          return (
            <div key={i} className={cn('relative flex flex-1 items-center py-2', side === 'left' ? 'pr-3' : 'pl-3')}>
              {m && <>
                <BracketMatch m={m} names={names} onEdit={onEdit} />
                <span aria-hidden className={cn('absolute top-1/2 h-px w-3 bg-line-strong', side === 'left' ? 'right-0' : 'left-0')} />
              </>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Two-sided bracket (Champions League style): the top half of the draw plays from the left, the bottom
 * half from the right, and both meet in the final in the middle. The third-place match sits under the final.
 */
export function Bracket({ rounds, names, onEdit }: { rounds: KnockoutRound[]; names: NameMap; onEdit?: (m: Match) => void }) {
  const main = rounds.filter((r) => !r.matches[0]?.isThirdPlace).sort((a, c) => a.round - c.round);
  const third = rounds.find((r) => r.matches[0]?.isThirdPlace);
  if (!main.length) return null;
  const last = main[main.length - 1].round;
  const final = main[main.length - 1];
  const early = main.slice(0, -1);
  const half = (r: KnockoutRound) => 2 ** (last - r.round) / 2; // positions per side in this round
  return (
    <div className="relative -mx-4 overflow-x-auto px-4 pb-2" role="region" aria-label={t('Knockout bracket')} tabIndex={0}>
      <div className={cn('mx-auto flex min-w-max justify-center gap-2', third && 'pb-28')}>
        {early.map((r) => <HalfColumn key={`l${r.round}`} r={r} cells={half(r)} offset={0} names={names} onEdit={onEdit} side="left" />)}
        <section className="flex w-56 shrink-0 flex-col px-2" aria-label={tr(final.name)}>
          <h3 className="mb-3 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-warning">
            <Trophy className="h-3.5 w-3.5" aria-hidden />{tr(final.name)}
          </h3>
          {/* The final sits level with the semi-finals; the third-place match hangs below it. */}
          <div className="relative flex min-h-48 flex-1 flex-col justify-center py-2">
            <div className="rounded-[var(--radius-control)] ring-1 ring-warning/30"><BracketMatch m={final.matches[0]} names={names} onEdit={onEdit} /></div>
            {third && (
              <div className="absolute inset-x-0 top-[calc(50%+3.25rem)]">
                <h3 className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-muted">{tr(third.name)}</h3>
                <BracketMatch m={third.matches[0]} names={names} onEdit={onEdit} />
              </div>
            )}
          </div>
        </section>
        {[...early].reverse().map((r) => <HalfColumn key={`r${r.round}`} r={r} cells={half(r)} offset={half(r)} names={names} onEdit={onEdit} side="right" />)}
      </div>
    </div>
  );
}

export function ChampionBanner({ podium, names }: { podium: Podium; names: NameMap }) {
  if (!podium.champion) return null;
  const c = names.get(podium.champion);
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line-strong bg-surface p-5 sm:p-6" data-testid="champion-banner">
      <Trophy className="absolute -right-4 -top-4 h-32 w-32 text-fg/[0.04]" aria-hidden />
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent"><Crown className="h-4 w-4" aria-hidden />{t('Champion')}</p>
      <p className="mt-2 flex items-center justify-center gap-2 font-display text-3xl font-bold sm:text-4xl">{c?.displayName}{c?.isHost && <HostBadge />}</p>
      {c?.team && <p className="text-sm text-muted">{c.team}</p>}
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {podium.runnerUp && <div className="flex items-center gap-1.5"><Medal className="h-4 w-4 text-muted" aria-hidden /><dt className="text-muted">{t('Runner-up')}</dt><dd className="font-medium">{names.get(podium.runnerUp)?.displayName}</dd></div>}
        {podium.third && <div className="flex items-center gap-1.5"><Medal className="h-4 w-4 text-warning/80" aria-hidden /><dt className="text-muted">{t('Third')}</dt><dd className="font-medium">{names.get(podium.third)?.displayName}</dd></div>}
      </dl>
    </div>
  );
}
