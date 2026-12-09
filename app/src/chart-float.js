// Every finite binary64 value is an integer multiple of the smallest subnormal, 2^-1074.
export function subnormalUnits(value, bitsOf) {
  const implicitBit = 1n << 52n;
  bitsOf.setFloat64(0, value);
  const bits = bitsOf.getBigUint64(0);
  const exponent = (bits >> 52n) & 0x7ffn;
  const fraction = bits & (implicitBit - 1n);
  const units = exponent === 0n ? fraction : (implicitBit | fraction) << (exponent - 1n);
  return value < 0 ? -units : units;
}

// Round the exact quotient once, to the nearest binary64 value, with ties to even.
export function roundedValue(units, divisor) {
  const negative = units < 0n;
  const magnitude = negative ? -units : units;
  const whole = magnitude / divisor;
  const shift = Math.max(0, whole.toString(2).length - 53);
  const step = divisor << BigInt(shift);
  let significand = whole >> BigInt(shift);
  const twiceRemainder = 2n * (magnitude - significand * step);
  if (twiceRemainder > step || (twiceRemainder === step && significand % 2n !== 0n)) significand++;
  const value = Number(significand) * 2 ** (shift - 1074);
  return negative ? -value : value;
}
