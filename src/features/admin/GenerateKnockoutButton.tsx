import { GitBranch } from 'lucide-react';
import { useToast } from '@/components/ui/overlay';
import { Button } from '@/components/ui/primitives';
import { useTournamentActions } from '@/features/tournaments/queries';
import { t, tr } from '@/i18n';
import { errorMessage } from '@/lib/utils';

/** Organizer-only shortcut shown in the bracket tabs once every group match is played. */
export function GenerateKnockoutButton({ tournamentId }: { tournamentId: string }) {
  const actions = useTournamentActions(tournamentId);
  const toast = useToast();
  const run = async () => {
    try {
      const warnings = (await actions.generateKnockout.mutateAsync()) ?? [];
      warnings.forEach((w) => toast('warning', tr(w)));
      toast('success', t('Knockout bracket generated.'));
    } catch (e) { toast('error', errorMessage(e)); }
  };
  return (
    <Button variant="primary" loading={actions.generateKnockout.isPending} onClick={run}>
      <GitBranch className="h-4 w-4" />{t('Generate knockout bracket')}
    </Button>
  );
}
