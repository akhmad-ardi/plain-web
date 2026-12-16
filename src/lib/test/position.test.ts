import { describe, expect, it } from "vitest";
import {
  POSITION_STEP,
  calculateMovePosition,
  getNextAppendPosition,
  rebalanceColumnTasks,
} from "@/lib/position";

describe("position utilities", () => {
  it("menghitung posisi append baru (1024 jika kosong, max + 1024 jika ada)", () => {
    expect(getNextAppendPosition([])).toBe(1024);
    expect(getNextAppendPosition([1024, 2048])).toBe(3072);
    expect(getNextAppendPosition([512, 3072, 1536])).toBe(4096);
  });

  it("menghitung posisi move pada berbagai kondisi", () => {
    expect(calculateMovePosition(null, null)).toEqual({
      position: POSITION_STEP,
      needsRebalance: false,
    });
    expect(calculateMovePosition(null, 1024)).toEqual({
      position: 512,
      needsRebalance: false,
    });
    expect(calculateMovePosition(2048, null)).toEqual({
      position: 3072,
      needsRebalance: false,
    });
    expect(calculateMovePosition(1024, 2048)).toEqual({
      position: 1536,
      needsRebalance: false,
    });
  });

  it("mendeteksi ambang batas rebalance ketika selisih posisi < 0.000001", () => {
    const tight = calculateMovePosition(100, 100.0000005);
    expect(tight.needsRebalance).toBe(true);

    const topTight = calculateMovePosition(null, 0.000001);
    expect(topTight.needsRebalance).toBe(true);
  });

  it("menjaga urutan tetap ketat pada stress test 1.000 pemindahan berturut-turut", () => {
    let items = [
      { id: "a", position: 1024 },
      { id: "b", position: 2048 },
      { id: "moving", position: 3072 },
    ];

    for (let i = 0; i < 1000; i += 1) {
      const sorted = [...items].sort((x, y) => x.position - y.position);
      const withoutMoving = sorted.filter((item) => item.id !== "moving");
      const after = withoutMoving[0];
      const before = withoutMoving[1];

      const { position, needsRebalance } = calculateMovePosition(
        after.position,
        before.position,
      );

      const updated = [...withoutMoving, { id: "moving", position }].sort(
        (x, y) => x.position - y.position,
      );

      items = needsRebalance ? rebalanceColumnTasks(updated) : updated;

      expect(items.map((item) => item.id)).toEqual([after.id, "moving", before.id]);
      expect(items[0].position).toBeLessThan(items[1].position);
      expect(items[1].position).toBeLessThan(items[2].position);
    }
  });
});
