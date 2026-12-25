import { ArrowRight, GitBranch, ListOrdered, Plus, ShieldCheck, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/AppShell';
import { TournamentCard, TournamentCardSkeleton } from '@/components/tournament/TournamentBits';
import { Alert, Button, EmptyState } from '@/components/ui/primitives';
import type { TournamentSummary } from '@/data';
import { service } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTournaments } from '@/features/tournaments/queries';
import { t } from '@/i18n';
import { errorMessage } from '@/lib/utils';

function Row({ title, items, loading, empty }: { title: string; items: TournamentSummary[]; loading: boolean; empty: string }) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="text-2xl font-bold">{title}</h2>
        <Link to="/tournaments" className="text-sm text-muted hover:text-accent">{t('View all')}</Link>
      </div>
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <TournamentCardSkeleton key={i} />)}</div>
      ) : items.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.slice(0, 3).map((x) => <TournamentCard key={x.id} t={x} />)}</div>
      ) : (
        <p className="rounded-[var(--radius-control)] border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}

export function HomePage() {
  const { data, isLoading, error, refetch } = useTournaments();
  const { isOrganizer } = useAuth();
  const all = (data ?? []).filter((x) => x.status !== 'draft' && x.status !== 'cancelled');
  const live = all.filter((x) => x.status === 'in_progress');
  const upcoming = all.filter((x) => x.status === 'registration_open' || x.status === 'registration_closed')
    .sort((a, b) => (a.startsAt ?? '9').localeCompare(b.startsAt ?? '9'));
  const finished = all.filter((x) => x.status === 'completed').sort((a, b) => (b.startsAt ?? '').localeCompare(a.startsAt ?? ''));
  const canCreate = isOrganizer || service.mode === 'local';

  const features = [
    { icon: ListOrdered, title: t('Standings from results'), text: t('Points, goal difference and head-to-head tie-breakers are computed from recorded scores — never typed in by hand.') },
    { icon: GitBranch, title: t('Brackets that stay valid'), text: t('Winners advance automatically. Correct an old result and affected later matches are reset, not silently kept.') },
    { icon: ShieldCheck, title: t('Organizer controls'), text: t('Only a tournament’s organizers can draw groups or enter scores — enforced by the database, not just the UI.') },
  ];

  return (
    <>
      <section>
        <PageContainer className="py-14 text-center sm:py-24">
          <p className="text-sm font-semibold text-accent">{t('EA SPORTS FC 27 · Local & campus events')}</p>
          <h1 className="mx-auto mt-3 max-w-4xl text-[clamp(2.5rem,7vw,4.5rem)] text-balance font-bold leading-[1.05] tracking-[-0.035em]">{t('Run the bracket.')}<br /><span className="text-muted">{t('Not the spreadsheet.')}</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">
            {t('Registration, group draws, fixtures, live standings and knockout brackets for FC 27 tournaments — with results that update for every player in the room.')}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/tournaments"><Button variant="primary" size="lg">{t('Explore tournaments')}<ArrowRight className="h-4 w-4" aria-hidden /></Button></Link>
            {canCreate && <Link to="/admin/tournaments/new"><Button variant="outline" size="lg"><Plus className="h-4 w-4" aria-hidden />{t('Create tournament')}</Button></Link>}
          </div>
          <ul className="mt-14 grid gap-3 text-left md:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-card">
                <Icon className="h-7 w-7 text-accent" aria-hidden />
                <p className="mt-4 text-lg font-semibold">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>
      <PageContainer className="space-y-12 pb-16">
        {error ? (
          <Alert tone="danger" title={t('Could not load tournaments')} action={<Button size="sm" onClick={() => refetch()}>{t('Retry')}</Button>}>{errorMessage(error)}</Alert>
        ) : !isLoading && all.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-10 w-10" />}
            title={t('No tournaments yet')}
            description={t('When an organizer publishes a tournament it will show up here.')}
            action={canCreate && <Link to="/admin/tournaments/new"><Button variant="primary"><Plus className="h-4 w-4" />{t('Create the first one')}</Button></Link>}
          />
        ) : (
          <>
            {(isLoading || live.length > 0) && <Row title={t('Live now')} items={live} loading={isLoading} empty="" />}
            <Row title={t('Upcoming')} items={upcoming} loading={isLoading} empty={t('No upcoming tournaments at the moment.')} />
            <Row title={t('Recently completed')} items={finished} loading={isLoading} empty={t('No completed tournaments yet.')} />
          </>
        )}
      </PageContainer>
    </>
  );
}
