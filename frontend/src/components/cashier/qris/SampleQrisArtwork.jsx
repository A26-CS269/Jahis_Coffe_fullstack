export default function SampleQrisArtwork({ seedText = 'JAHISCOFFEE' }) {
  const size = 21;
  const cells = [];
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r, c) =>
    (r < 7 && c < 7) ||
    (r < 7 && c >= size - 7) ||
    (r >= size - 7 && c < 7);

  const isFinderDark = (r, c) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  for (let r = 0; r < size; r += 1) {
    for (let col = 0; col < size; col += 1) {
      let dark = false;
      if (isFinder(r, col)) {
        dark = isFinderDark(r, col);
      } else if (r === 6 || col === 6) {
        dark = (r + col) % 2 === 0;
      } else {
        const bit = ((r * 31 + col * 17 + (hash >>> 0)) * 2654435761) >>> 28;
        dark = bit % 2 === 0;
      }
      if (dark) {
        cells.push(
          <rect
            key={`${r}-${col}`}
            x={col * 8 + 8}
            y={r * 8 + 8}
            width="7"
            height="7"
            rx="1.4"
            fill="#20120b"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox="0 0 184 184"
      className="mx-auto h-48 w-48 rounded-xl bg-white p-2 shadow-2xs ring-1 ring-cream-200"
      aria-label="Ilustrasi QRIS"
    >
      {cells}
    </svg>
  );
}
