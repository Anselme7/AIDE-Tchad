'use client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { useEffect } from 'react';

/** Éditeur de texte riche : rédaction sans code (PRD §8.2). Le HTML est nettoyé côté serveur à l'enregistrement. */
export function RichEditor({ value, onChange, rtl }: { value: string; onChange: (html: string) => void; rtl?: boolean }) {
  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false })],
    content: value,
    immediatelyRender: false,
    editorProps: { attributes: { class: 'prose-site min-h-[220px] rounded-b-[10px] border-[1.5px] border-paper-line bg-white p-3 focus:outline-none', dir: rtl ? 'rtl' : 'ltr' } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => { if (editor && value !== editor.getHTML()) editor.commands.setContent(value, false); }, [value, editor]);
  if (!editor) return null;
  const b = (label: string, active: boolean, run: () => void) => (
    <button type="button" onClick={run} className={`rounded px-2.5 py-1 text-sm font-semibold ${active ? 'bg-brand text-white' : 'bg-paper-alt'}`}>{label}</button>
  );
  const link = () => {
    const url = window.prompt('Adresse du lien (https://…)');
    if (url === null) return;
    url === '' ? editor.chain().focus().unsetLink().run() : editor.chain().focus().setLink({ href: url }).run();
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1 rounded-t-[10px] border-[1.5px] border-b-0 border-paper-line bg-paper p-1.5">
        {b('G', editor.isActive('bold'), () => editor.chain().focus().toggleBold().run())}
        {b('I', editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run())}
        {b('Titre', editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        {b('Liste', editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run())}
        {b('1.2.3', editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run())}
        {b('Lien', editor.isActive('link'), link)}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
