export const TELEMETRY_THRESHOLDS = {
  veAnomaly: 3.0,
  ifsAnomaly: 0.75,
  veModerate: 1.5,
  ifsModerate: 0.45,
} as const;

export type TelemetryBucket = "UNUSUAL" | "MODERATE" | "STAGNANT";

export function classifyTelemetryBucket(v_e: number, ifs: number): TelemetryBucket {
  if (v_e >= TELEMETRY_THRESHOLDS.veAnomaly || ifs >= TELEMETRY_THRESHOLDS.ifsAnomaly) return "UNUSUAL";
  if (v_e >= TELEMETRY_THRESHOLDS.veModerate || ifs >= TELEMETRY_THRESHOLDS.ifsModerate) return "MODERATE";
  return "STAGNANT";
}
