import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FIELD_TYPES, LOCKED_FIELD_KEYS, OPTION_TYPES } from '@shared/constants.js';
import { Alert, Button, Card, Field, ListControls } from '../../components/ui.jsx';
import { moveItem, randomId } from '../../format.js';
import { useSaveEvent } from './useSaveEvent.js';

// Common questions, added with one click
const PRESETS = [
  { key: 'phone', label: 'Phone', type: 'phone' },
  { key: 'college', label: 'College / University', type: 'short_text' },
  { key: 'course', label: 'Course / Branch', type: 'short_text' },
  { key: 'year', label: 'Year of study', type: 'dropdown', options: ['1st', '2nd', '3rd', '4th'] },
  { key: 'company', label: 'Company', type: 'short_text' },
  { key: 'designation', label: 'Designation', type: 'short_text' },
  { key: 'age', label: 'Age', type: 'number', min: 1, max: 120 },
  { key: 'gender', label: 'Gender', type: 'radio', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'long_text' },
];

const HAS_LIMITS = ['short_text', 'long_text', 'number'];

export default function FormBuilderTab() {
  const { event } = useOutletContext();
  const { save, busy, error, errors, saved, saveLabel } = useSaveEvent('form', '/form');
  const [fields, setFields] = useState(event.formFields);

  const update = (index, changes) =>
    setFields((list) => list.map((field, i) => (i === index ? { ...field, ...changes } : field)));
  const add = (field) =>
    setFields((list) => [...list, { required: false, options: [], ...field }]);

  const unusedPresets = PRESETS.filter((preset) => !fields.some((f) => f.key === preset.key));

  return (
    <div className="space-y-4">
      <Card title="Questions on the registration form">
        <div className="space-y-3">
          {fields.map((field, index) => {
            const locked = LOCKED_FIELD_KEYS.includes(field.key);
            const problem = (name) => errors[`formFields.${index}.${name}`];
            return (
              <div key={field.key} className="space-y-3 rounded-lg border border-slate-200 p-3">
                <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                  <Field label="Label" error={problem('label')}>
                    <input className="input" value={field.label} onChange={(e) => update(index, { label: e.target.value })} />
                  </Field>
                  <Field label="Type" error={problem('type')}>
                    <select className="input" value={field.type} disabled={locked} onChange={(e) => update(index, { type: e.target.value, min: undefined, max: undefined })}>
                      {Object.entries(FIELD_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </Field>
                </div>

                {OPTION_TYPES.includes(field.type) && (
                  <Field label="Options" hint="One per line" error={problem('options')}>
                    <textarea className="input" rows="3" value={field.options.join('\n')} onChange={(e) => update(index, { options: e.target.value.split('\n') })} />
                  </Field>
                )}

                {HAS_LIMITS.includes(field.type) && (
                  <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                    {['min', 'max'].map((rule) => (
                      <Field key={rule} label={`${rule === 'min' ? 'Minimum' : 'Maximum'} ${field.type === 'number' ? 'value' : 'length'}`} error={problem(rule)}>
                        <input className="input" type="number" value={field[rule] ?? ''} onChange={(e) => update(index, { [rule]: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      </Field>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={field.required} disabled={locked} onChange={(e) => update(index, { required: e.target.checked })} />
                    Mandatory{locked && ' (always collected)'}
                  </label>
                  <ListControls
                    index={index}
                    count={fields.length}
                    onMove={(to) => setFields((list) => moveItem(list, index, to))}
                    onRemove={locked ? undefined : () => setFields((list) => list.filter((_, i) => i !== index))}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Add a question">
        <div className="flex flex-wrap gap-2">
          {unusedPresets.map((preset) => (
            <Button key={preset.key} variant="secondary" onClick={() => add(preset)}>+ {preset.label}</Button>
          ))}
          <Button onClick={() => add({ key: `f_${randomId()}`, label: '', type: 'short_text' })}>+ Custom field</Button>
        </div>
      </Card>

      <Alert>{error}</Alert>
      <Alert type="success">{saved && 'Saved'}</Alert>
      <Button
        loading={busy}
        onClick={async () => {
          const updated = await save({ formFields: fields });
          if (updated) setFields(updated.formFields);
        }}
      >{saveLabel}</Button>
    </div>
  );
}
