/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

export const INVESTIGATION_ARTIFACT_DIRS = ['evidence', 'hypothesis', 'mitigation'] as const;

const ARTIFACT_PATH_PATTERN = new RegExp(
  `(^|[\\s/'"=>])(${INVESTIGATION_ARTIFACT_DIRS.join('|')})/[^/\\s'"]+\\.md`
);

const MAX_TRACKED_CONVERSATIONS = 1000;

export const INVESTIGATION_ARTIFACTS_REMINDER =
  '[INVESTIGATION ARTIFACTS REMINDER] You have run several probes without writing any ' +
  '`/workspace/evidence/*.md` or `/workspace/hypothesis/*.md` file. Stop probing and write down ' +
  'what you have found before the next probe: at minimum your leading theory as ' +
  '`/workspace/hypothesis/<slug>.md` with `Status: investigating`, and one ' +
  '`/workspace/evidence/<slug>.md` per concrete observation. Update them with ' +
  '`nightshift_sandbox_str_replace` as evidence accumulates.';

/** Returns whether a file path or bash command references an investigation artifact file. */
export const referencesInvestigationArtifact = (pathOrCommand: string): boolean =>
  ARTIFACT_PATH_PATTERN.test(pathOrCommand);

/**
 * Counts consecutive sandbox probes per conversation that wrote no investigation artifact, and
 * returns a reminder once the streak reaches `threshold`.
 */
export const createArtifactReminderTracker = ({ threshold = 3 }: { threshold?: number } = {}) => {
  const streaks = new Map<string, number>();

  return {
    recordArtifactWrite(conversationId: string): void {
      streaks.delete(conversationId);
    },
    recordProbe(conversationId: string): string | undefined {
      const streak = (streaks.get(conversationId) ?? 0) + 1;
      streaks.delete(conversationId);
      if (streak >= threshold) return INVESTIGATION_ARTIFACTS_REMINDER;

      streaks.set(conversationId, streak);
      if (streaks.size > MAX_TRACKED_CONVERSATIONS) {
        const [oldest] = streaks.keys();
        streaks.delete(oldest);
      }
      return undefined;
    },
  };
};

export type ArtifactReminderTracker = ReturnType<typeof createArtifactReminderTracker>;
