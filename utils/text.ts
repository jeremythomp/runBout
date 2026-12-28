export function truncateText(text: string, ratio = 0.75): string {
  if (!text) return text;
  const maxLength = Math.floor(text.length * ratio);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}...`;
}
