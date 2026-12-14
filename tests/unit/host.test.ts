import { describe, expect, it } from 'vitest';
import { nameMap } from '@/components/matches/MatchCard';
import { isHost } from '@/engine';
import { makeParticipants, makeTournament } from './helpers';

describe('organizer playing in their own tournament (CEO mark)', () => {
  const t = makeTournament();
  const [a, b, c] = makeParticipants(3, t.id);
  const host = { ...a, userId: t.ownerId, displayName: 'temcch' };
  const other = { ...b, userId: 'someone-else' };
  const copycat = { ...c, userId: null, displayName: 'temcch' }; // same name, no account

  it('recognises the entry by the linked account, not by the name', () => {
    expect(isHost(host, t)).toBe(true);
    expect(isHost(other, t)).toBe(false);
    expect(isHost(copycat, t)).toBe(false);
  });

  it('nameMap marks only the owner entry and leaves the source objects untouched', () => {
    const names = nameMap([host, other, copycat], t.ownerId);
    expect(names.get(host.id)?.isHost).toBe(true);
    expect(names.get(other.id)?.isHost).toBeUndefined();
    expect(names.get(copycat.id)?.isHost).toBeUndefined();
    expect(host).not.toHaveProperty('isHost');
  });

  it('nameMap without an owner marks nobody', () => {
    expect([...nameMap([host, other]).values()].some((p) => p.isHost)).toBe(false);
  });
});
