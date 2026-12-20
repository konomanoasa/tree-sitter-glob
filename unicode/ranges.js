export function propertyRanges(points) {
  const ranges = [];
  for (const point of points.toSorted((a, b) => a - b)) {
    const last = ranges.at(-1);
    if (last && point === last[1] + 1) last[1] = point;
    else ranges.push([point, point]);
  }
  return ranges;
}

export function characterRanges(ranges) {
  const codePointEscape = (point) => `\\u{${point.toString(16)}}`;
  return ranges
    .map(([first, last]) =>
      first === last
        ? codePointEscape(first)
        : `${codePointEscape(first)}-${codePointEscape(last)}`,
    )
    .join("");
}

export function rangeRows(ranges) {
  return ranges.map(
    ([lo, hi]) => `  {0x${lo.toString(16)}, 0x${hi.toString(16)}},`,
  );
}
