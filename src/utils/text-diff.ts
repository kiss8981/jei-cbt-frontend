export function textDifference(a: string, b: string) {
  const left = Array.from(a);
  const right = Array.from(b);
  let start = 0;
  while (start < left.length && start < right.length && left[start] === right[start])
    start++;
  let end = 0;
  while (
    end < left.length - start &&
    end < right.length - start &&
    left[left.length - 1 - end] === right[right.length - 1 - end]
  )
    end++;
  return [left, right].map((text) => ({
    before: text.slice(0, start).join(""),
    change: text.slice(start, text.length - end).join(""),
    after: end ? text.slice(-end).join("") : "",
  }));
}
