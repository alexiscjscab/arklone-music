export function formatDurationSeconds(durationSeconds: number | null | undefined) {
  if (
    durationSeconds === null
    || durationSeconds === undefined
    || !Number.isFinite(durationSeconds)
    || durationSeconds < 0
  ) {
    return '--:--';
  }

  const totalSeconds = Math.floor(durationSeconds);
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`;
}

export function formatDurationMilliseconds(durationMilliseconds: number | null | undefined) {
  return formatDurationSeconds(
    durationMilliseconds === null || durationMilliseconds === undefined
      ? null
      : durationMilliseconds / 1000,
  );
}