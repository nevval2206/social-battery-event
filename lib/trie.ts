interface TrieNode {
  [char: string]: TrieNode | string | undefined;
  $?: string;
}

export function buildTrie(words: string[]): TrieNode {
  const root: TrieNode = {};
  words.forEach((word) => {
    let node = root;
    word.toLowerCase().split("").forEach((char) => {
      if (!node[char]) node[char] = {};
      node = node[char] as TrieNode;
    });
    node.$ = word;
  });
  return root;
}

export function trieSuggestions(root: TrieNode, prefix: string, limit = 8): string[] {
  let node: TrieNode | undefined = root;
  for (const char of prefix.toLowerCase()) {
    node = node[char] as TrieNode | undefined;
    if (!node) return [];
  }
  const found: string[] = [];
  const walk = (current: TrieNode) => {
    if (found.length >= limit) return;
    if (current.$) found.push(current.$);
    Object.keys(current)
      .filter((key) => key !== "$")
      .sort()
      .forEach((key) => walk(current[key] as TrieNode));
  };
  walk(node);
  return found;
}

export function countTrieNodes(node: TrieNode): number {
  return (
    1 +
    Object.keys(node)
      .filter((key) => key !== "$")
      .reduce((sum, key) => sum + countTrieNodes(node[key] as TrieNode), 0)
  );
}
