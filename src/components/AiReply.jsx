import React from 'react';

function inline(text) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index} className="rounded bg-slate-100 px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export function AiReply({ content }) {
  const blocks = [];
  let code;
  let separated = false;
  for (const rawLine of String(content || '').split('\n')) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      if (code) code = null;
      else {
        code = { kind: 'code', lines: [] };
        blocks.push(code);
      }
      continue;
    }
    if (code) {
      code.lines.push(rawLine);
      continue;
    }
    if (!line) {
      separated = true;
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)/);
    const list = line.match(/^(?:([-*•])|(\d+)[.)])\s+(.+)/);
    const kind = heading ? 'heading' : list ? (list[2] ? 'ol' : 'ul') : /^[-*_]{3,}$/.test(line) ? 'rule' : 'p';
    const text = heading?.[2] || list?.[3] || line;
    const previous = blocks.at(-1);
    if (!separated && previous?.kind === kind && ['ol', 'ul', 'p'].includes(kind)) previous.lines.push(text);
    else blocks.push({ kind, start: Number(list?.[2]) || undefined, lines: [text] });
    separated = false;
  }

  return <div className="min-w-0 space-y-3.5 break-words text-[15px] leading-[1.75] text-[#172b46]">
    {blocks.map(({ kind, lines, start }, index) => {
      if (kind === 'heading') return <h3 key={index} className="pt-1 text-base font-bold leading-snug text-[#071b38]">{inline(lines[0])}</h3>;
      if (kind === 'rule') return <hr key={index} className="border-[#e2ebf3]" />;
      if (kind === 'code') return <pre key={index} className="overflow-x-auto rounded-xl bg-slate-100 p-3 text-sm"><code>{lines.join('\n')}</code></pre>;
      if (kind === 'p') return <p key={index} className="whitespace-pre-line">{inline(lines.join('\n'))}</p>;
      const List = kind;
      return <List key={index} start={start} className={`space-y-1 pl-6 ${kind === 'ol' ? 'list-decimal' : 'list-disc'}`}>
        {lines.map((line, item) => <li key={item} className="pl-1">{inline(line)}</li>)}
      </List>;
    })}
  </div>;
}
