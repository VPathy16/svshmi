export interface DiffLine {
  type: 'same' | 'add' | 'del';
  oldNum: number | null;
  newNum: number | null;
  text: string;
}

/**
 * Computes a clean line-level diff between two file versions.
 * Uses prefix/suffix trimming + bounded LCS for instant interactive performance.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replace(/\n$/, '').split('\n');
  const b = after.replace(/\n$/, '').split('\n');

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;

  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA--;
    endB--;
  }

  const out: DiffLine[] = [];
  for (let i = 0; i < start; i++) {
    out.push({ type: 'same', oldNum: i + 1, newNum: i + 1, text: a[i] });
  }

  const midA = a.slice(start, endA + 1);
  const midB = b.slice(start, endB + 1);

  if (midA.length * midB.length > 40000) {
    midA.forEach((line, idx) => out.push({ type: 'del', oldNum: start + idx + 1, newNum: null, text: line }));
    midB.forEach((line, idx) => out.push({ type: 'add', oldNum: null, newNum: start + idx + 1, text: line }));
  } else {
    const m = midA.length;
    const n = midB.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        out.push({ type: 'same', oldNum: start + i + 1, newNum: start + j + 1, text: midA[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        out.push({ type: 'del', oldNum: start + i + 1, newNum: null, text: midA[i] });
        i++;
      } else {
        out.push({ type: 'add', oldNum: null, newNum: start + j + 1, text: midB[j] });
        j++;
      }
    }
    while (i < m) {
      out.push({ type: 'del', oldNum: start + i + 1, newNum: null, text: midA[i] });
      i++;
    }
    while (j < n) {
      out.push({ type: 'add', oldNum: null, newNum: start + j + 1, text: midB[j] });
      j++;
    }
  }

  for (let k = 0; k < a.length - 1 - endA; k++) {
    out.push({
      type: 'same',
      oldNum: endA + 2 + k,
      newNum: endB + 2 + k,
      text: a[endA + 1 + k],
    });
  }

  return out;
}
