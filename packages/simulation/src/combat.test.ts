import { describe, it, expect } from "vitest";
import { COMBAT } from "shared";
import { attackPower, defensePower, powerRatio } from "./combat";

describe("combat", () => {
  it("räknar anfallsstyrka från soldater och arbetare", () => {
    expect(attackPower(10, 5)).toBe(5 * COMBAT.soldierAttack + 10 * COMBAT.workerAttack);
  });

  it("ökar försvar med risknivå och rivaler", () => {
    expect(defensePower(0, false)).toBe(0);
    expect(defensePower(3, false)).toBe(3 * COMBAT.riskDefenseFactor);
    expect(defensePower(3, true)).toBe(3 * COMBAT.riskDefenseFactor + COMBAT.rivalDefense);
  });

  it("powerRatio är oändlig mot helt säkra noder", () => {
    expect(powerRatio({ workers: 5, soldiers: 1, riskLevel: 0, rivalControlled: false })).toBe(
      Number.POSITIVE_INFINITY,
    );
  });

  it("powerRatio sjunker när faran ökar", () => {
    const low = powerRatio({ workers: 10, soldiers: 5, riskLevel: 1, rivalControlled: false });
    const high = powerRatio({ workers: 10, soldiers: 5, riskLevel: 4, rivalControlled: false });
    expect(high).toBeLessThan(low);
  });
});
