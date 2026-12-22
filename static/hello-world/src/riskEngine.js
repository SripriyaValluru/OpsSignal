
/**
 * OpsSignal Reliability Scoring Engine
 *
 * Produces an illustrative maintenance-attention score from 0 to 100.
 * This is not a clinically validated prediction or a safety decision.
 */

export const RULESET_VERSION = "1.0.0";

const MAX_POINTS = {
  overduePM: 25,
  recurringBreakdowns: 25,
  downtime: 20,
  repairDuration: 10,
  criticality: 15,
  noBackup: 5,
};

function getDateOnly(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
}

function createFactor(name, points, maxPoints, evidence) {
  return {
    name,
    points: Math.min(maxPoints, Math.max(0, points)),
    maxPoints,
    evidence,
  };
}

function getCategory(score) {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 30) return "Moderate";
  return "Low";
}

export function evaluateEquipmentRisk(
  equipment,
  { asOfDate = new Date(), rulesetVersion = RULESET_VERSION } = {}
) {
  if (!equipment || typeof equipment !== "object") {
    throw new Error("Equipment details are required.");
  }

  const factors = [];

  // 1. Overdue preventive maintenance: up to 25 points.
  const today = getDateOnly(asOfDate);
  const nextPM = getDateOnly(equipment.nextPmDate);

  if (nextPM === null) {
    factors.push(
      createFactor(
        "Overdue preventive maintenance",
        0,
        MAX_POINTS.overduePM,
        "Next preventive maintenance date is unavailable."
      )
    );
  } else if (today !== null && nextPM < today) {
    factors.push(
      createFactor(
        "Overdue preventive maintenance",
        MAX_POINTS.overduePM,
        MAX_POINTS.overduePM,
        `Preventive maintenance was due on ${equipment.nextPmDate}.`
      )
    );
  } else {
    factors.push(
      createFactor(
        "Overdue preventive maintenance",
        0,
        MAX_POINTS.overduePM,
        "Preventive maintenance is not overdue."
      )
    );
  }

  // 2. Recurring breakdowns: 3 or more events reach the maximum.
  const breakdownCount = Math.max(
    0,
    Number(equipment.breakdownCount) || 0
  );
  const breakdownPoints = Math.min(
    MAX_POINTS.recurringBreakdowns,
    (breakdownCount / 3) * MAX_POINTS.recurringBreakdowns
  );

  factors.push(
    createFactor(
      "Recurring breakdowns",
      breakdownPoints,
      MAX_POINTS.recurringBreakdowns,
      `${breakdownCount} breakdown event(s) recorded.`
    )
  );

  // 3. Downtime: 20 or more hours reach the maximum.
  const downtimeHours = Math.max(
    0,
    Number(equipment.downtimeHours) || 0
  );
  const downtimePoints = Math.min(
    MAX_POINTS.downtime,
    (downtimeHours / 20) * MAX_POINTS.downtime
  );

  factors.push(
    createFactor(
      "Equipment downtime",
      downtimePoints,
      MAX_POINTS.downtime,
      `${downtimeHours} downtime hour(s) recorded.`
    )
  );

  // 4. Repair duration: 8 or more hours reach the maximum.
  const repairDurationHours = Math.max(
    0,
    Number(equipment.repairDurationHours) || 0
  );
  const repairPoints = Math.min(
    MAX_POINTS.repairDuration,
    (repairDurationHours / 8) * MAX_POINTS.repairDuration
  );

  factors.push(
    createFactor(
      "Repair duration",
      repairPoints,
      MAX_POINTS.repairDuration,
      `${repairDurationHours} repair hour(s) recorded.`
    )
  );

  // 5. Equipment criticality.
  const criticality = String(equipment.criticality || "").toLowerCase();

  const criticalityPoints = {
    critical: 15,
    high: 10,
    medium: 5,
    low: 0,
  }[criticality] ?? 0;

  factors.push(
    createFactor(
      "Equipment criticality",
      criticalityPoints,
      MAX_POINTS.criticality,
      criticality
        ? `Equipment criticality is ${equipment.criticality}.`
        : "Equipment criticality is unavailable."
    )
  );

  // 6. No backup equipment.
  const hasBackup = equipment.hasBackup;

  factors.push(
    createFactor(
      "Backup availability",
      hasBackup === false ? MAX_POINTS.noBackup : 0,
      MAX_POINTS.noBackup,
      hasBackup === false
        ? "No backup equipment is available."
        : hasBackup === true
          ? "Backup equipment is available."
          : "Backup availability is unavailable."
    )
  );

  const total = factors.reduce((sum, factor) => sum + factor.points, 0);
  const score = Math.round(total);

  return {
    score,
    category: getCategory(score),
    factors,
    rulesetVersion,
    disclaimer:
      "Illustrative maintenance-attention score. Not a clinically validated prediction or a substitute for professional review.",
  };
}
