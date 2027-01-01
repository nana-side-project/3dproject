// Every headless *-check.ts belongs to exactly one group. The runner rejects
// missing, duplicate and stale entries, so adding a check requires a CI choice.
// Fast checks keep a 120 s per-file budget. Slow checks retain their full default
// durations and locations; a failure is never a reason to move or skip a check.
const fast = [
  'science-records', 'manual-husk-records', 'husk-soak-records', 'husk-soak-batch',
  'sail-lots', 'sail-work', 'sail-voyage', 'sail-cord-settlement',
  'sail-raft-checkpoint', 'sail-inputs', 'sail-weave-offer', 'cord-twist-offer',
  'cord-load-compaction',
  'cord-integer-load',
  'sail-raft-science',
  'husk-soak', 'husk-host', 'cord-host', 'sail-voyage-host', 'worksite-look-fill', 'live-status', 'live-scrim', 'live-cues', 'bubble', 'fleet', 'cam2', 'fleet-director', 'fixed', 'sights', 'bench-wood', 'shore-bench', 'live-director', 'live-chapter', 'live-en', 'trial', 'say-words', 'sail-look', 'bamboo-carry', 'milestone',
  'science-wet-wick', 'science-dry-wick-comparison',
  'coir-cord-identity',
  'manual-husk-handover', 'coir-cord-handover',
  'coir-cord-work', 'coir-cord-lots', 'coir-cord-load', 'coir-cord-science',
  'manual-husk-workflow',
  'manual-husk-work',
  'manual-husk-separation',
  'ai-pool', 'assembly', 'body', 'chapter1', 'chapter2', 'shelve', 'weather-pot', 'brain-weather', 'gauge-epoch', 'gauge-hypothesis', 'house', 'house-door', 'hypo', 'island-science', 'island-time', 'journal', 'tide', 'crabs', 'sea-level', 'tide-reach', 'husk-tide', 'no-way', 'way-gap', 'shore-edge', 'driftwood-step', 'notice-once', 'stuck-places', 'quiet-finish', 'residents-water',
  'acting-launch', 'apart', 'lamp', 'look2', 'look-files', 'built2', 'spawn', 'plant-cull', 'reef-cull', 'school2',
  'lantern', 'lantern-brain', 'lantern-residents', 'lantern-sky', 'lantern-study',
  'lumau', 'map', 'mind', 'model-size', 'nav', 'pottery-host', 'process-runner',
  'science-barometer-pot', 'science-charcoal', 'science-clay-prep',
  'science-fired-pot-assembly', 'science-firewood', 'science-integration',
  'science-oil-lamp', 'science-pit-fire', 'science-pottery', 'science-vessel',
  'save-migration', 'settle', 'social', 'storm-watch', 'status-labels', 'values', 'wall', 'wear', 'words', 'world-switch', 'worlds',
  'isle-wall', 'isle-off', 'isle-no', 'isle-same', 'isle-deeds', 'isle-hold', 'isle-felt', 'isle-hands',
];

// The isle of ?play=1 (src/isle, src/actors, src/play), while it is being made: these fail until their part is there. None runs in CI. Each
// moves to `fast` when it passes with no stand-in in force (src/isle/index.ts).
const isle = ['isle-book', 'isle-feel', 'isle-play', 'isle-habit'];

const slow = [
  'acting',   // (known failures: it fails when a test fails more often than scripts/fixtures/acting/known.json says)
  'advanced-life', 'appear', 'astra-wreck', 'bait', 'bird', 'carpet', 'carpet-stuck', 'cave', 'circle',
  'clay-chain', 'clip', 'coral-depth', 'coral-overlap', 'coral-rock',
  'cruise-motion', 'day-lot', 'director', 'director-pingpong', 'dolphin',
  'eagleray', 'fell', 'firewood-habit', 'first-load', 'float', 'hunt', 'iguana', 'jacks', 'jitter', 'kame-shore', 'offer', 'remark',
  'jump', 'kame-hunger', 'keep-about', 'lab', 'sea-readers', 'lobos-benthos', 'lobos-fish-life',
  'lobos-forest', 'lobos-otters', 'lobos-visitors', 'manta', 'manta-stuck',
  'manta-terrain', 'manta-transit', 'moray', 'motion', 'oil-chain', 'oil-wood',
  'passthrough', 'pointlobos', 'raft-habit', 'route', 'sail-host', 'sealion', 'sim', 'status',
  'stuck', 'tar-chain', 'tideline', 'trade', 'turtle-breath', 'turtle-view',
  'water', 'wood-stall',
];

// These scripts print measurements without asserting their acceptable range.
// Their execution can succeed, but the runner must not call that a semantic pass.
const diagnostics = new Set([
  'clip', 'coral-overlap', 'director', 'director-pingpong', 'hunt', 'jitter',
  'jump', 'manta-stuck', 'motion', 'sim', 'stuck',
]);

export const checks = Object.freeze([
  ...fast.map((name) => ({ name, group: 'fast', kind: diagnostics.has(name) ? 'diagnostic' : 'assertion', timeoutSeconds: 120 })),
  ...slow.map((name) => ({ name, group: 'slow', kind: diagnostics.has(name) ? 'diagnostic' : 'assertion', timeoutSeconds: 1200 })),
  ...isle.map((name) => ({ name, group: 'isle', kind: 'assertion', timeoutSeconds: 600 })),
].map((check) => Object.freeze({ ...check, file: `scripts/${check.name}-check.ts` })));
