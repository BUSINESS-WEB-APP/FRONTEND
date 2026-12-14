import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Unlink,
  Undo2,
  Redo2,
  RemoveFormatting,
  Quote,
  Check,
  X,
} from 'lucide-react';
import { getTextStats, normalizeToHtml, sanitizeRichHtml } from '../utils/richText';

function ToolbarButton({ active, title, onClick, children, disabled = false }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onMouseDown={(e) => {
        // Keep selection inside contentEditable when clicking toolbar controls
        e.preventDefault();
      }}
      onClick={onClick}
      className={`h-8 min-w-[32px] px-2 rounded-md inline-flex items-center justify-center text-xs font-medium transition-colors cursor-pointer disabled:opacity-35 ${
        active
          ? 'bg-[#171717] text-white shadow-xs'
          : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
      }`}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Write your page content here...',
  editorKey = 'default',
}) {
  const editorRef = useRef(null);
  const lastHtmlRef = useRef('');
  const savedRangeRef = useRef(null);

  const [blockType, setBlockType] = useState('P');
  const [formats, setFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    ul: false,
    ol: false,
  });
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  const normalizedIncoming = useMemo(() => normalizeToHtml(value), [value]);
  const stats = useMemo(() => getTextStats(normalizedIncoming), [normalizedIncoming]);

  // Sync external value into DOM only when switching sections/tabs or external reset
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (normalizedIncoming !== lastHtmlRef.current) {
      el.innerHTML = normalizedIncoming || '<p><br></p>';
      lastHtmlRef.current = normalizedIncoming;
    }
  }, [normalizedIncoming, editorKey]);

  const updateToolbarState = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;

    try {
      const rawBlock = (document.queryCommandValue('formatBlock') || 'p')
        .replace(/[<>]/g, '')
        .toUpperCase();
      setBlockType(
        ['H1', 'H2', 'H3', 'BLOCKQUOTE', 'P'].includes(rawBlock) ? rawBlock : 'P'
      );
      setFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
      });
    } catch {
      // Ignore queryCommandState errors in detached selections
    }
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', updateToolbarState);
    return () => document.removeEventListener('selectionchange', updateToolbarState);
  }, [updateToolbarState]);

  const emitChange = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeRichHtml(el.innerHTML);
    lastHtmlRef.current = sanitized;
    onChange?.(sanitized);
    updateToolbarState();
  }, [onChange, updateToolbarState]);

  const runCommand = (cmd, arg = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand(cmd, false, arg);
    } catch {
      // ignore unsupported command
    }
    emitChange();
  };

  const handleBlockChange = (tag) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand('formatBlock', false, `<${tag}>`);
    } catch {
      document.execCommand('formatBlock', false, tag);
    }
    emitChange();
  };

  const openLinkPopover = () => {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    setLinkUrl('https://');
    setLinkModalOpen(true);
  };

  const applyLink = () => {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) {
      setLinkModalOpen(false);
      return;
    }
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }

    if (sel && sel.isCollapsed) {
      // Insert clickable link text when no text was highlighted
      const a = document.createElement('a');
      a.href = cleanUrl;
      a.textContent = cleanUrl;
      if (/^https?:/i.test(cleanUrl)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (range) {
        range.insertNode(a);
        range.setStartAfter(a);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else {
      document.execCommand('createLink', false, cleanUrl);
    }

    setLinkModalOpen(false);
    savedRangeRef.current = null;
    emitChange();
  };

  const handlePaste = (e) => {
    const text = e.clipboardData?.getData('text/plain');
    const html = e.clipboardData?.getData('text/html');
    if (html) {
      e.preventDefault();
      const cleaned = sanitizeRichHtml(html);
      document.execCommand('insertHTML', false, cleaned);
      emitChange();
    } else if (text !== undefined) {
      e.preventDefault();
      document.execCommand('insertText', false, text);
      emitChange();
    }
  };

  return (
    <div className="bg-white border border-black/10 rounded-xl shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="bg-neutral-50/90 border-b border-black/10 px-3 py-2.5 flex flex-wrap items-center gap-1">
        {/* Heading / Paragraph Selector */}
        <select
          aria-label="Text format"
          value={blockType}
          onChange={(e) => handleBlockChange(e.target.value)}
          className="h-8 rounded-md border border-black/15 bg-white px-2.5 text-xs font-medium text-neutral-900 focus:outline-none focus:border-black cursor-pointer mr-1"
        >
          <option value="P">Paragraph</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <div className="h-5 w-px bg-black/10 mx-1 hidden sm:block" />

        {/* Inline formatting */}
        <ToolbarButton title="Bold" active={formats.bold} onClick={() => runCommand('bold')}>
          <Bold className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Italic" active={formats.italic} onClick={() => runCommand('italic')}>
          <Italic className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Underline"
          active={formats.underline}
          onClick={() => runCommand('underline')}
        >
          <Underline className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="h-5 w-px bg-black/10 mx-1" />

        {/* Lists & Quote */}
        <ToolbarButton
          title="Bullet List"
          active={formats.ul}
          onClick={() => runCommand('insertUnorderedList')}
        >
          <List className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Numbered List"
          active={formats.ol}
          onClick={() => runCommand('insertOrderedList')}
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Block Quote"
          active={blockType === 'BLOCKQUOTE'}
          onClick={() => handleBlockChange(blockType === 'BLOCKQUOTE' ? 'P' : 'BLOCKQUOTE')}
        >
          <Quote className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="h-5 w-px bg-black/10 mx-1" />

        {/* Links */}
        <ToolbarButton title="Insert Link" active={linkModalOpen} onClick={openLinkPopover}>
          <Link2 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Remove Link" onClick={() => runCommand('unlink')}>
          <Unlink className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="h-5 w-px bg-black/10 mx-1" />

        {/* Undo / Redo / Clear */}
        <ToolbarButton title="Undo" onClick={() => runCommand('undo')}>
          <Undo2 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton title="Redo" onClick={() => runCommand('redo')}>
          <Redo2 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Clear Formatting"
          onClick={() => {
            runCommand('removeFormat');
            handleBlockChange('P');
          }}
        >
          <RemoveFormatting className="w-3.5 h-3.5" />
        </ToolbarButton>
      </div>

      {/* Inline Link Input Popover */}
      {linkModalOpen && (
        <div className="bg-neutral-50 border-b border-black/10 px-4 py-2.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Link URL:
          </span>
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkModalOpen(false);
              }
            }}
            placeholder="https://rawform.in/shop or /contact"
            className="flex-1 min-w-[200px] h-8 rounded-md border border-black/20 bg-white px-3 text-xs text-neutral-900 focus:outline-none focus:border-black"
          />
          <button
            type="button"
            onClick={applyLink}
            className="h-8 px-3 rounded-md bg-[#171717] text-white text-xs font-medium inline-flex items-center gap-1 hover:bg-neutral-800 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Apply
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="h-8 px-2.5 rounded-md border border-black/15 bg-white text-neutral-600 text-xs hover:bg-neutral-100 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Cancel
          </button>
        </div>
      )}

      {/* Spacious auto-growing editing area (no internal scrollbars) */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        onPaste={handlePaste}
        className="rawform-richtext min-h-[420px] sm:min-h-[480px] p-6 sm:p-8 bg-white focus:outline-none"
      />

      {/* Footer stats bar */}
      <div className="bg-neutral-50/70 border-t border-black/10 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
        <span>Supports headings, bold, italic, lists &amp; links</span>
        <span className="tabular-nums font-medium text-neutral-600">
          {stats.words} words • {stats.chars} characters
        </span>
      </div>
    </div>
  );
}
