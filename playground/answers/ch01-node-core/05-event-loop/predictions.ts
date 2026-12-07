export const predictions: Record<string, string[]> = {
  basic: ["A", "D", "C", "B"],
  nextTickVsPromise: ["S", "T1", "P1"],
  timeoutVsImmediate: ["IMMEDIATE", "TIMEOUT"],
  asyncAwait: ["S1", "F1", "S2", "F2"],
  microtaskBetweenTimers: ["T1", "P1", "T2"],
  nextTickInsidePromise: ["N1", "P1", "P2", "N2"]
}
