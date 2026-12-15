import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeElevatorDispatchState,
  normalizeElevatorFloors,
  parseFloorNumber,
} from '../src/utils/elevatorRouterMath.ts';

describe('Elevator Dispatch Queue Router Math Suite (TDD Isolation)', () => {
  it('parseFloorNumber mengekstrak angka lantai dan fallback aman saat tanpa digit', () => {
    assert.equal(parseFloorNumber('LT 12', 1), 12);
    assert.equal(parseFloorNumber('Lantai 03', 1), 3);
    assert.equal(parseFloorNumber('LOBBY', 5), 5);
  });

  it('normalizeElevatorFloors membatasi maksimal 5 lantai dan memberi fallback saat input kosong', () => {
    const fallback = normalizeElevatorFloors([]);
    assert.equal(fallback.length, 3);
    assert.equal(fallback[0].floorNumber, 12);

    const custom = normalizeElevatorFloors([
      { floor: 'LT 15', waiting: 6, status: 'DIJEMPUT' },
      { floor: 'LT 09', waiting: 4, status: 'GABUNG RUTE' },
    ]);
    assert.equal(custom.length, 2);
    assert.equal(custom[0].floorNumber, 15);
    assert.equal(custom[1].waiting, 4);
  });

  it('computeElevatorDispatchState menurunkan waktu tunggu & menjemput seluruh lantai secara deterministik', () => {
    const floors = normalizeElevatorFloors([
      { floor: 'LT 12', waiting: 4, status: 'DIJEMPUT' },
      { floor: 'LT 08', waiting: 7, status: 'GABUNG RUTE' },
      { floor: 'LT 03', waiting: 2, status: 'PRIORITAS' },
    ]);

    const early = computeElevatorDispatchState(floors, 5, 150);
    const mid = computeElevatorDispatchState(floors, 65, 150);
    const late = computeElevatorDispatchState(floors, 130, 150);

    assert.equal(early.servedCount, 0);
    assert.equal(early.remainingWaiting, 13);
    assert.equal(early.stampProgress, 0);

    assert.ok(mid.waitTimeSec < early.waitTimeSec, 'Waktu tunggu harus menurun saat routing berjalan');
    assert.ok(Number.isFinite(mid.cabinFloor), 'Posisi kabin tidak boleh NaN');

    assert.equal(late.servedCount, 3);
    assert.equal(late.remainingWaiting, 0);
    assert.ok(late.waitTimeSec < mid.waitTimeSec, 'Waktu tunggu akhir harus paling rendah');
    assert.equal(late.stampProgress, 1);
  });
});
