export type Item = { slot: string; name: string; quality: string };
export type Snapshot = { id: number; level: number; gear: Item[]; taken_at: string };
export type Change = { snapshotId: number; takenAt: string; text: string };

// Takes snapshots newest first and describes what differs from the one before each.
export function describeChanges(snapshots: Snapshot[]): Change[] {
  const changes: Change[] = [];
  for (let i = 0; i < snapshots.length - 1; i++) {
    const next = snapshots[i];
    const previous = snapshots[i + 1];
    const add = (text: string) => changes.push({ snapshotId: next.id, takenAt: next.taken_at, text });

    if (next.level !== previous.level) add(`Level ${previous.level} to ${next.level}`);

    const before = new Map(previous.gear.map((item) => [item.slot, item.name]));
    const after = new Map(next.gear.map((item) => [item.slot, item.name]));
    for (const slot of new Set([...before.keys(), ...after.keys()])) {
      const from = before.get(slot);
      const to = after.get(slot);
      if (from === to) continue;
      if (!from) add(`${slot}: equipped ${to}`);
      else if (!to) add(`${slot}: removed ${from}`);
      else add(`${slot}: ${from} to ${to}`);
    }
  }
  return changes;
}
