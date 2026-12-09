// Process CPU includes concurrent V8 work. Earlier Node 22 releases only provide process CPU.
export const cpuUsage = process.threadCpuUsage ?? process.cpuUsage;

// Scale the second median back to the first size in case the CPU clock undercounts the first.
export function unitBaseline(medians, sizes) {
  return Math.max(medians[0], medians[1] * sizes[0] / sizes[1]);
}

export function medianRunTimes(run, inputs, repeats) {
  const trials = 11;
  for (let warmup = 0; warmup < 8; warmup++) {
    for (const input of inputs) run(input);
  }

  const samples = inputs.map(() => []);
  for (let trial = 0; trial < trials; trial++) {
    for (let offset = 0; offset < inputs.length; offset++) {
      // Rotate sizes between trials and use CPU time to exclude time descheduled under host load.
      const i = (trial + offset) % inputs.length;
      const start = cpuUsage();
      for (let repeat = 0; repeat < repeats; repeat++) run(inputs[i]);
      const { user, system } = cpuUsage(start);
      samples[i].push((user + system) / 1000 / repeats);
    }
  }
  return samples.map((times) => times.sort((a, b) => a - b)[Math.floor(trials / 2)]);
}
