export function leafText(node) {
  if (!node.childCount) return [node.text];
  return node.children.flatMap(leafText);
}
