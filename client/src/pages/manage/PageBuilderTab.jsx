// Landing page builder: editor on one side, live preview on the other.

import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FONTS, SECTION_TYPES, TEMPLATES } from '@shared/constants.js';
import ImageUpload from '../../components/ImageUpload.jsx';
import LandingPage from '../../components/LandingPage.jsx';
import { Alert, Button, Card, Field, ListControls } from '../../components/ui.jsx';
import { moveItem, randomId } from '../../format.js';
import { useSaveEvent } from './useSaveEvent.js';

function ContentField({ definition, value, onChange }) {
  const { label, kind } = definition;
  if (kind === 'image') return <ImageUpload label={label} value={value} onChange={onChange} />;
  return (
    <Field label={label} hint={kind === 'link' ? 'For example https://example.com' : undefined}>
      {kind === 'textarea' ? (
        <textarea className="input" rows="3" value={value || ''} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="input" value={value || ''} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/** Inputs for one section, built from its definition in SECTION_TYPES. */
function SectionEditor({ section, onChange }) {
  const definition = SECTION_TYPES[section.type];
  // Updates use a function so a finishing upload never overwrites newer typing
  const setContent = (change) => onChange((current) => ({ ...current, content: change(current.content) }));

  if (definition.fields) {
    return definition.fields.map((field) => (
      <ContentField key={field.key} definition={field} value={section.content[field.key]} onChange={(value) => setContent((c) => ({ ...c, [field.key]: value }))} />
    ));
  }

  const items = section.content.items || [];
  const setItems = (change) => setContent((c) => ({ ...c, items: change(c.items || []) }));

  return (
    <>
      {items.map((item, index) => (
        <div key={item.rowId || index} className="space-y-2 rounded-lg bg-slate-50 p-3">
          <div className="flex justify-end">
            <ListControls
              index={index}
              count={items.length}
              onMove={(to) => setItems((list) => moveItem(list, index, to))}
              onRemove={() => setItems((list) => list.filter((_, i) => i !== index))}
            />
          </div>
          {definition.itemFields.map((field) => (
            <ContentField
              key={field.key}
              definition={field}
              value={item[field.key]}
              onChange={(value) => setItems((list) => list.map((it, i) => (i === index ? { ...it, [field.key]: value } : it)))}
            />
          ))}
        </div>
      ))}
      <Button variant="secondary" onClick={() => setItems((list) => [...list, { rowId: randomId() }])}>
        + Add {definition.itemName}
      </Button>
    </>
  );
}

export default function PageBuilderTab() {
  const { event } = useOutletContext();
  const { save, busy, error, saved, saveLabel } = useSaveEvent('page', '/page');
  const [page, setPage] = useState(event.page);
  const [openId, setOpenId] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [showPreview, setShowPreview] = useState(false); // small screens only

  const set = (key, value) => setPage((p) => ({ ...p, [key]: value }));
  const setTheme = (key, value) => setPage((p) => ({ ...p, theme: { ...p.theme, [key]: value } }));
  const setSections = (change) => setPage((p) => ({ ...p, sections: change(p.sections) }));
  const move = (from, to) => setSections((list) => moveItem(list, from, to));

  function addSection(type) {
    if (!type) return;
    const id = randomId();
    setSections((list) => [...list, { id, type, title: SECTION_TYPES[type].title, content: {} }]);
    setOpenId(id);
  }

  const editor = (
    <div className="space-y-4">
      <Card title="Appearance">
        <div className="space-y-3">
          <Field label="Template">
            <select className="input" value={page.template} onChange={(e) => set('template', e.target.value)}>
              {Object.entries(TEMPLATES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Font">
            <select className="input" value={page.theme.font} onChange={(e) => setTheme('font', e.target.value)}>
              {Object.keys(FONTS).map((font) => <option key={font} value={font}>{font[0].toUpperCase() + font.slice(1)}</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-4">
            {[['primaryColor', 'Accent'], ['backgroundColor', 'Background'], ['textColor', 'Text']].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="color" value={page.theme[key]} onChange={(e) => setTheme(key, e.target.value)} />
                {label}
              </label>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Headings">
        <div className="space-y-3">
          <Field label="Page heading">
            <input className="input" value={page.heading} onChange={(e) => set('heading', e.target.value)} />
          </Field>
          <Field label="Subheading">
            <input className="input" value={page.subheading} onChange={(e) => set('subheading', e.target.value)} />
          </Field>
          <Field label="Highlights" hint="One per line, up to 10">
            <textarea className="input" rows="3" value={page.highlights.join('\n')} onChange={(e) => set('highlights', e.target.value.split('\n'))} />
          </Field>
          <p className="text-xs text-slate-500">The banner and logo are set in the Details tab.</p>
        </div>
      </Card>

      <Card title="Sections">
        <div className="space-y-2">
          {page.sections.map((section, index) => (
            <div
              key={section.id}
              className="rounded-lg border border-slate-200"
              onDragOver={(e) => dragIndex !== null && e.preventDefault()}
              onDrop={() => move(dragIndex, index)}
            >
              <div className="flex flex-wrap items-center gap-2 p-2">
                <span
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragEnd={() => setDragIndex(null)}
                  className="cursor-grab px-1 text-slate-400 select-none"
                  title="Drag to reorder"
                >
                  ⠿
                </span>
                <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium" onClick={() => setOpenId(openId === section.id ? null : section.id)} aria-expanded={openId === section.id}>
                  {openId === section.id ? '▾' : '▸'} {section.title}
                </button>
                <ListControls index={index} count={page.sections.length} onMove={(to) => move(index, to)} onRemove={() => setSections((list) => list.filter((s) => s.id !== section.id))} />
              </div>
              {openId === section.id && (
                <div className="space-y-3 border-t border-slate-200 p-3">
                  <Field label="Section heading">
                    <input className="input" value={section.title} onChange={(e) => setSections((list) => list.map((s) => (s.id === section.id ? { ...s, title: e.target.value } : s)))} />
                  </Field>
                  <SectionEditor
                    section={section}
                    onChange={(change) => setSections((list) => list.map((s) => (s.id === section.id ? change(s) : s)))}
                  />
                </div>
              )}
            </div>
          ))}
          <select className="input" value="" onChange={(e) => addSection(e.target.value)} aria-label="Add a section">
            <option value="">+ Add a section…</option>
            {Object.entries(SECTION_TYPES).map(([type, { title }]) => <option key={type} value={type}>{title}</option>)}
          </select>
        </div>
      </Card>

      <Alert>{error}</Alert>
      <Alert type="success">{saved && 'Saved'}</Alert>
      <Button
        loading={busy}
        onClick={async () => {
          const updated = await save(page);
          if (updated) setPage(updated.page);
        }}
      >{saveLabel}</Button>
    </div>
  );

  return (
    <div>
      <Button variant="secondary" className="mb-3 lg:hidden" onClick={() => setShowPreview(!showPreview)}>
        {showPreview ? 'Back to editor' : 'Show preview'}
      </Button>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={showPreview ? 'hidden lg:block' : ''}>{editor}</div>
        <div className={`${showPreview ? '' : 'hidden lg:block'} self-start overflow-hidden rounded-xl border border-slate-300 lg:sticky lg:top-4`}>
          <p className="bg-slate-800 px-3 py-1 text-xs text-white">Live preview (not saved yet)</p>
          <div className="max-h-[80vh] overflow-y-auto">
            <LandingPage event={{ ...event, page }} registration={{ open: true }} preview />
          </div>
        </div>
      </div>
    </div>
  );
}
