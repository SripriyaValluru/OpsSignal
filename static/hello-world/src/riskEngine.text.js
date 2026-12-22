
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  evaluateEquipmentRisk,
  RULESET_VERSION,
} from "./riskEngine.js";

const AS_OF_DATE = "2026-12-16";

describe("OpsSignal Reliability Scoring Engine", () => {
  it("returns a Low score for equipment with no risk factors", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-20",
        breakdownCount: 0,
        downtimeHours: 0,
        repairDurationHours: 0,
        criticality: "Low",
        hasBackup: true,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.score, 0);
    assert.equal(result.category, "Low");
  });

  it("assigns maximum points for overdue PM", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-10",
        breakdownCount: 0,
        downtimeHours: 0,
        repairDurationHours: 0,
        criticality: "Low",
        hasBackup: true,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.factors[0].points, 25);
  });

  it("caps breakdown points at 25", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-20",
        breakdownCount: 5,
        downtimeHours: 0,
        repairDurationHours: 0,
        criticality: "Low",
        hasBackup: true,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.factors[1].points, 25);
  });

  it("caps downtime and repair points at their maximums", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-20",
        breakdownCount: 0,
        downtimeHours: 30,
        repairDurationHours: 12,
        criticality: "Low",
        hasBackup: true,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.factors[2].points, 20);
    assert.equal(result.factors[3].points, 10);
  });

  it("returns Critical for the ICU monitor demo scenario", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-12",
        breakdownCount: 3,
        downtimeHours: 19,
        repairDurationHours: 0,
        criticality: "Critical",
        hasBackup: false,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.score, 89);
    assert.equal(result.category, "Critical");
  });

  it("includes evidence and ruleset version", () => {
    const result = evaluateEquipmentRisk(
      {
        nextPmDate: "2026-12-20",
        breakdownCount: 1,
        downtimeHours: 2,
        repairDurationHours: 1,
        criticality: "Medium",
        hasBackup: true,
      },
      { asOfDate: AS_OF_DATE }
    );

    assert.equal(result.rulesetVersion, RULESET_VERSION);
    assert.equal(result.factors.length, 6);
    assert.ok(result.factors.every((factor) => factor.evidence));
  });

  it("rejects missing equipment input", () => {
    assert.throws(
      () => evaluateEquipmentRisk(null),
      /Equipment details are required/
    );
  });
});
