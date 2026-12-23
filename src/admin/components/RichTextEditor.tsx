import { useEffect, useRef } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import { sanitizeHtml } from '../../lib/sanitize';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastHtmlRef = useRef<string>(value);

  useEffect(() => {
    if (editorRef.current && value !== lastHtmlRef.current) {
      editorRef.current.innerHTML = sanitizeHtml(value);
      lastHtmlRef.current = value;
    }
  }, [value]);

  const exec = (cmd: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (editorRef.current) {
      const clean = sanitizeHtml(editorRef.current.innerHTML);
      lastHtmlRef.current = clean;
      onChange(clean);
    }
  };

  const handleLink = () => {
    const url = window.prompt('लिंक URL टाका (Enter URL):', 'https://');
    if (url && /^https?:\/\//i.test(url.trim())) {
      exec('createLink', url.trim());
    }
  };

  return (
    <div className="border border-outline-strong rounded bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-outline bg-surface-ground">
        <button
          type="button"
          onClick={() => exec('bold')}
          title="Bold"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          title="Italic"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'H2')}
          title="Heading 2"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'H3')}
          title="Heading 3"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <Heading3 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          title="Bullet List"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertOrderedList')}
          title="Numbered List"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
          title="Quote"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <Quote className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleLink}
          title="Insert Link"
          className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-outline text-on-surface"
        >
          <LinkIcon className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => {
          if (!editorRef.current) return;
          const clean = sanitizeHtml(editorRef.current.innerHTML);
          lastHtmlRef.current = clean;
          onChange(clean);
        }}
        className="min-h-[240px] max-h-[460px] overflow-y-auto p-4 text-[15px] leading-relaxed text-on-surface focus:outline-none [&_h2]:font-headline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:my-2 [&_h3]:font-headline [&_h3]:text-lg [&_h3]:font-bold [&_h3]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-primary [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }}
      />
    </div>
  );
}
