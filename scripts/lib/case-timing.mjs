export function medianRunTimes(run, inputs, repeats) {
  for (let warmup = 0; warmup < 24; warmup++) {
    for (const input of inputs) run(input);
  }

  const samples = inputs.map(() => []);
  for (let trial = 0; trial < 9; trial++) {
    for (let offset = 0; offset < inputs.length; offset++) {
      // Rotate sizes between trials and use CPU time to exclude time descheduled under host load.
      const i = (trial + offset) % inputs.length;
      const start = process.cpuUsage();
      for (let repeat = 0; repeat < repeats; repeat++) run(inputs[i]);
      const { user, system } = process.cpuUsage(start);
      samples[i].push((user + system) / 1000 / repeats);
    }
  }
  return samples.map((times) => times.sort((a, b) => a - b)[4]);
}
