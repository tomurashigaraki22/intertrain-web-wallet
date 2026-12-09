// "0x" stays apart so every group is four characters; two even rows leave no group alone on a line
export function addressRows(address: string): [string[], string[]] {
  const prefix = address.startsWith("0x") ? "0x" : "";
  const groups = address.slice(prefix.length).match(/.{1,4}/g) ?? [];
  const half = Math.ceil(groups.length / 2);
  const first = groups.slice(0, half);
  return [prefix ? [prefix, ...first] : first, groups.slice(half)];
}
