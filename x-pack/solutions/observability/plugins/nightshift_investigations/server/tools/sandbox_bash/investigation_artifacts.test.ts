/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import {
  INVESTIGATION_ARTIFACTS_REMINDER,
  createArtifactReminderTracker,
  referencesInvestigationArtifact,
} from './investigation_artifacts';

describe('referencesInvestigationArtifact', () => {
  it.each([
    'evidence/foo.md',
    'hypothesis/bar.md',
    'mitigation/rollback.md',
    '/workspace/evidence/foo.md',
    '/workspace/hypothesis/bar.md',
    "cat > /workspace/mitigation/rollback.md <<'EOF'\nkubectl rollout undo\nEOF",
    'echo "# spike" >evidence/spike.md',
  ])('detects %s', (value) => {
    expect(referencesInvestigationArtifact(value)).toBe(true);
  });

  it.each([
    'skills/foo.py',
    '/workspace/decision-trees/monitors.md',
    '/workspace/cortex/INDEX.md',
    'evidence.md',
    'hypothetical/x.md',
    '/workspace/evidence/notes.txt',
    'curl "$CONNECTOR_CONFIG_URL/_query"',
  ])('rejects %s', (value) => {
    expect(referencesInvestigationArtifact(value)).toBe(false);
  });
});

describe('createArtifactReminderTracker', () => {
  it('returns the reminder on the threshold probe and then restarts the streak', () => {
    const tracker = createArtifactReminderTracker({ threshold: 3 });

    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBe(INVESTIGATION_ARTIFACTS_REMINDER);
    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBe(INVESTIGATION_ARTIFACTS_REMINDER);
  });

  it('resets the streak when an artifact is written', () => {
    const tracker = createArtifactReminderTracker({ threshold: 3 });

    tracker.recordProbe('c1');
    tracker.recordProbe('c1');
    tracker.recordArtifactWrite('c1');

    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBe(INVESTIGATION_ARTIFACTS_REMINDER);
  });

  it('tracks each conversation separately', () => {
    const tracker = createArtifactReminderTracker({ threshold: 2 });

    tracker.recordProbe('c1');
    expect(tracker.recordProbe('c2')).toBeUndefined();
    expect(tracker.recordProbe('c1')).toBe(INVESTIGATION_ARTIFACTS_REMINDER);
  });

  it('evicts the least recently probed conversation past the cap', () => {
    const tracker = createArtifactReminderTracker({ threshold: 2 });

    tracker.recordProbe('oldest');
    for (let i = 0; i < 1000; i++) tracker.recordProbe(`c${i}`);

    expect(tracker.recordProbe('oldest')).toBeUndefined();
    expect(tracker.recordProbe('c999')).toBe(INVESTIGATION_ARTIFACTS_REMINDER);
  });
});
