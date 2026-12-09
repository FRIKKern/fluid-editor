// Process CPU includes concurrent V8 work. Earlier Node 22 releases only provide process CPU.
const cpuUsage = process.threadCpuUsage ?? process.cpuUsage;
const simulatedTick = Number(process.env.FLUID_TEST_CPU_TICK_MS ?? 0);
if (![0, 1, 4].includes(simulatedTick)) throw new Error('FLUID_TEST_CPU_TICK_MS must be 1 or 4');
const cpuTick = simulatedTick || 1;
const targetNs = 20_000_000;
const probeNs = 4_000_000;
const maxRepeats = 1_048_576;

function cpuTime() {
  const { user, system } = cpuUsage();
  const ms = (user + system) / 1000;
  // Quantize cumulative readings so a batch can straddle a tick boundary.
  return simulatedTick ? Math.floor(ms / simulatedTick) * simulatedTick : ms;
}

const median = (samples) => samples.sort((a, b) => a - b)[Math.floor(samples.length / 2)];

// Scale the second baseline back to the first size to allow for an unusually fast first median.
export function unitBaseline(baselines, sizes) {
  return Math.max(baselines[0], baselines[1] * sizes[0] / sizes[1]);
}

// Yield batches to the synchronous or asynchronous caller and keep the clocks and ordering shared.
function* wallBatchTime(index, repeats) {
  const start = process.hrtime.bigint();
  yield { index, repeats };
  return Number(process.hrtime.bigint() - start);
}

function* measureBatches(count, { warmups = 8, trials = 5 }) {
  for (let warmup = 0; warmup < warmups; warmup++) {
    for (let index = 0; index < count; index++) yield { index, repeats: 1 };
  }

  const repeatCounts = [];
  for (let index = 0; index < count; index++) {
    let repeats = 1;
    while (repeats < maxRepeats) {
      let elapsed = yield* wallBatchTime(index, repeats);
      if (elapsed >= probeNs) {
        // A descheduled probe can look much slower than the work itself.
        elapsed = Math.min(elapsed, yield* wallBatchTime(index, repeats));
        if (elapsed >= probeNs / 2) {
          repeats = Math.min(maxRepeats, Math.max(repeats, Math.ceil(repeats * targetNs / elapsed)));
          break;
        }
      }
      const growth = Math.min(16, probeNs / Math.max(elapsed, 1));
      repeats = Math.min(maxRepeats, Math.ceil(repeats * growth));
    }
    repeatCounts.push(repeats);
  }

  const samples = repeatCounts.map(() => ({ cpu: [], wall: [] }));
  for (let trial = 0; trial < trials; trial++) {
    for (let offset = 0; offset < count; offset++) {
      // Rotate input sizes between trials to spread warmup and collection effects.
      const index = (trial + offset) % count;
      const repeats = repeatCounts[index];
      const wallStart = process.hrtime.bigint();
      const cpuStart = cpuTime();
      yield { index, repeats };
      const cpuElapsed = cpuTime() - cpuStart;
      const wallElapsed = Number(process.hrtime.bigint() - wallStart);
      samples[index].cpu.push(cpuElapsed / repeats);
      samples[index].wall.push(wallElapsed / 1_000_000 / repeats);
    }
  }

  const cpu = samples.map((sample) => median(sample.cpu));
  const wall = samples.map((sample) => median(sample.wall));
  // Keep measured CPU medians for absolute caps and guard the denominators used for scaling.
  const baselines = cpu.map((ms, index) => Math.max(ms, cpuTick / repeatCounts[index]));
  return { cpu, wall, baselines };
}

export function medianRunTimes(run, inputs, options = {}) {
  const batches = measureBatches(inputs.length, options);
  let batch = batches.next();
  while (!batch.done) {
    const { index, repeats } = batch.value;
    for (let repeat = 0; repeat < repeats; repeat++) run(inputs[index]);
    batch = batches.next();
  }
  return batch.value;
}

export async function medianAsyncRunTimes(run, inputs, options = {}) {
  const batches = measureBatches(inputs.length, options);
  let batch = batches.next();
  while (!batch.done) {
    const { index, repeats } = batch.value;
    for (let repeat = 0; repeat < repeats; repeat++) await run(inputs[index]);
    batch = batches.next();
  }
  return batch.value;
}
