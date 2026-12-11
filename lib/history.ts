import type { Item } from '../supabase/functions/snapshot-gear/items';

export type { Item };
export type Snapshot = { id: number; level: number; gear: Item[]; taken_at: string; sample: boolean };
export type Change = { snapshotId: number; takenAt: string; sample: boolean; text: string; from?: Item; to?: Item };

// Takes snapshots newest first and describes what differs from the one before each.
export function describeChanges(snapshots: Snapshot[]): Change[] {
  const changes: Change[] = [];
  for (let i = 0; i < snapshots.length - 1; i++) {
    const next = snapshots[i];
    const previous = snapshots[i + 1];
    // A difference that involves invented data is itself invented.
    const sample = next.sample || previous.sample;
    const add = (text: string, from?: Item, to?: Item) =>
      changes.push({ snapshotId: next.id, takenAt: next.taken_at, sample, text, from, to });

    if (next.level !== previous.level) add(`Level ${previous.level} to ${next.level}`);

    const before = new Map(previous.gear.map((item) => [item.slot, item]));
    const after = new Map(next.gear.map((item) => [item.slot, item]));
    for (const slot of new Set([...before.keys(), ...after.keys()])) {
      const from = before.get(slot);
      const to = after.get(slot);
      if (from?.name === to?.name) continue;
      add(slot, from, to);
    }
  }
  return changes;
}
