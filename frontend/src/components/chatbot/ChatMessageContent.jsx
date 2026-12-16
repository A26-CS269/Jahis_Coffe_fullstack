function renderInlineSegments(text) {
  // Pecah pola **bold** dan *italic* secara aman tanpa dangerouslySetInnerHTML
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((segment, index) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={index} className="font-extrabold">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      return (
        <em key={index} className="italic">
          {segment.slice(1, -1)}
        </em>
      );
    }
    return <span key={index}>{segment}</span>;
  });
}

export default function ChatMessageContent({ content }) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let currentList = [];

  function flushList() {
    if (currentList.length > 0) {
      blocks.push({ type: 'list', items: currentList });
      currentList = [];
    }
  }

  lines.forEach((rawLine) => {
    const trimmed = rawLine.trim();
    const bulletMatch = trimmed.match(/^[-•*]\s+(.+)$/);
    const numberedMatch = trimmed.match(/^\d+\.\s+(.+)$/);

    if (bulletMatch) {
      currentList.push(bulletMatch[1]);
    } else if (numberedMatch) {
      currentList.push(numberedMatch[1]);
    } else {
      flushList();
      if (trimmed) {
        blocks.push({ type: 'p', text: trimmed });
      }
    }
  });
  flushList();

  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((block, idx) =>
        block.type === 'list' ? (
          <ul key={idx} className="ml-4 list-disc space-y-1">
            {block.items.map((item, liIdx) => (
              <li key={liIdx}>{renderInlineSegments(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={idx}>{renderInlineSegments(block.text)}</p>
        )
      )}
    </div>
  );
}
