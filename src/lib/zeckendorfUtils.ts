/**
 * Fibonacci-Based Constrained Numerical Representation System 
 * (Voltage-Bucket Zeckendorf Computation Model)
 */

export const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597];

/**
 * Normalizes a Fibonacci-weighted digit vector according to Zeckendorf Rules.
 * Rules:
 * A: Adjacent Pair Collapse - If d_i=1 and d_{i+1}=1, then d_i=0, d_{i+1}=0, d_{i+2} += 1
 * B: Carry Resolution - If d_i >= 2, then d_i = d_i % 2, d_{i+1} += d_i / 2
 */
export function normalize(digits: number[]): { result: number[], changed: boolean } {
  const n = digits.length;
  // Ensure we have enough space for potential carries at the end
  const state = [...digits, 0, 0]; 
  let changed = false;

  // We perform a single parallel pass with buffering as per specification
  const nextState = [...state];

  for (let i = 0; i < n; i++) {
    // Rule B: Carry Resolution (Higher priority or check first)
    if (state[i] >= 2) {
      const carry = Math.floor(state[i] / 2);
      nextState[i] -= carry * 2;
      nextState[i + 1] += carry;
      changed = true;
    }
  }

  // After resolving carries, we check for adjacency violations
  // Note: PDF says "all updates are applied after evaluation"
  // If we do both rule A and B in one pass, we might have conflicting updates.
  // Standard Zeckendorf normalization usually iterates.
  
  const stateAfterB = [...nextState];
  for (let i = 0; i < n - 1; i++) {
    // Rule A: Adjacent Pair Collapse
    if (stateAfterB[i] >= 1 && stateAfterB[i + 1] >= 1) {
      nextState[i] -= 1;
      nextState[i + 1] -= 1;
      nextState[i + 2] += 1;
      changed = true;
    }
  }

  const lastIdx = state.slice().reverse().findIndex(v => v > 0);
  const actualLength = lastIdx === -1 ? 0 : state.length - lastIdx;
  return { result: nextState.slice(0, Math.max(n, actualLength)), changed };
}

/**
 * Iteratively normalizes until fixed point.
 */
export function fullNormalize(digits: number[]): number[] {
  let { result, changed } = normalize(digits);
  let limit = 100; // Safety brake
  while (changed && limit > 0) {
    const next = normalize(result);
    result = next.result;
    changed = next.changed;
    limit--;
  }
  return result;
}

/**
 * Converts a decimal number to its Zeckendorf representation.
 */
export function toZeckendorf(num: number): number[] {
  if (num === 0) return [0];
  
  // Find Fibonacci weights
  const weights = [1, 2];
  while (weights[weights.length - 1] < num) {
    weights.push(weights[weights.length - 1] + weights[weights.length - 2]);
  }
  
  const result: number[] = new Array(weights.length).fill(0);
  let remaining = num;
  
  for (let i = weights.length - 1; i >= 0; i--) {
    if (weights[i] <= remaining) {
      result[i] = 1;
      remaining -= weights[i];
    }
  }
  
  return result;
}

/**
 * Calculates the value of a Fibonacci-weighted vector.
 */
export function fromZeckendorf(digits: number[]): number {
  const weights = [1, 2];
  while (weights.length < digits.length) {
    weights.push(weights[weights.length - 1] + weights[weights.length - 2]);
  }
  
  return digits.reduce((sum, val, i) => sum + val * weights[i], 0);
}
