const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const easeInOut = (t: number): number => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

export interface ElevatorFloorStop {
  floor: string;
  waiting: number;
  status: string;
}

export interface NormalizedElevatorFloor extends ElevatorFloorStop {
  floorNumber: number;
}

export interface ElevatorFloorFrameState extends NormalizedElevatorFloor {
  arriveFrame: number;
  reached: boolean;
  active: boolean;
}

export interface ElevatorDispatchFrameState {
  cabinFloor: number;
  maxFloor: number;
  cabinProgress: number;
  servedCount: number;
  totalWaiting: number;
  remainingWaiting: number;
  waitTimeSec: number;
  stampProgress: number;
  floorStates: ElevatorFloorFrameState[];
}

const DEFAULT_FLOORS: readonly ElevatorFloorStop[] = [
  { floor: 'LT 12', waiting: 4, status: 'DIJEMPUT' },
  { floor: 'LT 08', waiting: 7, status: 'GABUNG RUTE' },
  { floor: 'LT 03', waiting: 2, status: 'PRIORITAS' },
];

export const parseFloorNumber = (label: string, fallback: number): number => {
  const m = String(label || '').match(/(\d+)/);
  if (!m) return Math.max(1, fallback);
  const parsed = Number.parseInt(m[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Math.max(1, fallback);
};

export const normalizeElevatorFloors = (
  rawFloors: ReadonlyArray<Partial<ElevatorFloorStop>> | null | undefined
): NormalizedElevatorFloor[] => {
  const source = Array.isArray(rawFloors) && rawFloors.length > 0 ? rawFloors : DEFAULT_FLOORS;
  return source.slice(0, 5).map((item, idx) => {
    const floor = String(item?.floor || `LT ${Math.max(1, 12 - idx * 4)}`).trim();
    const waitingRaw = Number(item?.waiting);
    const waiting = Number.isFinite(waitingRaw) && waitingRaw >= 0 ? Math.round(waitingRaw) : 3;
    const status = String(item?.status || 'DIJEMPUT').trim();
    return {
      floor,
      waiting,
      status,
      floorNumber: parseFloorNumber(floor, Math.max(1, 12 - idx * 3)),
    };
  });
};

/**
 * Menghitung posisi kabin lift, status penjemputan tiap lantai, dan penurunan waktu tunggu
 * gedung secara deterministik pada frame tertentu.
 */
export const computeElevatorDispatchState = (
  floors: readonly NormalizedElevatorFloor[],
  frame: number,
  durationInFrames = 150
): ElevatorDispatchFrameState => {
  const safeFloors = floors.length > 0 ? floors : normalizeElevatorFloors(DEFAULT_FLOORS);
  const dur = Math.max(60, durationInFrames);
  const routeStart = Math.round(dur * 0.14); // ~21f pada 150f
  const routeEnd = Math.round(dur * 0.70);   // ~105f pada 150f
  const stampStart = routeEnd;

  const highestStop = Math.max(...safeFloors.map((f) => f.floorNumber), 12);
  const maxFloor = Math.max(12, highestStop);
  const waypoints = [maxFloor, ...safeFloors.map((f) => f.floorNumber)];
  const segCount = Math.max(1, waypoints.length - 1);
  const routeSpan = Math.max(1, routeEnd - routeStart);

  const rawProgress = clamp((frame - routeStart) / routeSpan);
  const segFloat = rawProgress * segCount;
  const segIdx = Math.min(segCount - 1, Math.floor(segFloat));
  const localT = easeInOut(clamp(segFloat - segIdx));
  const cabinFloor = waypoints[segIdx] + (waypoints[segIdx + 1] - waypoints[segIdx]) * localT;

  let servedCount = 0;
  let remainingWaiting = 0;
  const totalWaiting = safeFloors.reduce((acc, f) => acc + f.waiting, 0);

  const floorStates: ElevatorFloorFrameState[] = safeFloors.map((f, idx) => {
    const arriveFrame = Math.round(routeStart + ((idx + 1) / segCount) * routeSpan);
    const reached = frame >= arriveFrame;
    const active = frame >= routeStart + (idx / segCount) * routeSpan && !reached;
    if (reached) {
      servedCount += 1;
    } else {
      remainingWaiting += f.waiting;
    }
    return { ...f, arriveFrame, reached, active };
  });

  const startWaitSec = Math.max(45, 52 + totalWaiting * 3);
  const endWaitSec = Math.max(18, Math.round(startWaitSec * 0.36));
  const waitTimeSec = Math.round(startWaitSec - (startWaitSec - endWaitSec) * easeInOut(rawProgress));
  const stampProgress = clamp((frame - stampStart) / 14);

  return {
    cabinFloor,
    maxFloor,
    cabinProgress: rawProgress,
    servedCount,
    totalWaiting,
    remainingWaiting,
    waitTimeSec,
    stampProgress,
    floorStates,
  };
};
