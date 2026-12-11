export interface VoiceTrainingSampleState {
  id: string;
  status: string;
  created_at: string;
}

/** Restituisce il campione addestrato più recente, indipendentemente dall'ordine della query. */
export function findLatestTrainedSample<T extends VoiceTrainingSampleState>(samples: T[]): T | undefined {
  return samples
    .filter((sample) => sample.status === "ready")
    .reduce<T | undefined>((latest, sample) => {
      if (!latest) return sample;
      return new Date(sample.created_at).getTime() > new Date(latest.created_at).getTime() ? sample : latest;
    }, undefined);
}
