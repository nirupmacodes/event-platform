import { useState } from 'react';
import { api } from '../api.js';

/** Uploads an image straight away and reports its URL to the parent. */
export default function ImageUpload({ label, value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = ''; // lets the same file be picked again
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError('Image must be 2 MB or smaller');

    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('image', file);
      onChange((await api.post('/uploads', form)).url);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {value && <img src={value} alt="" className="h-16 max-w-40 rounded-lg border object-cover" />}
        <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={upload} disabled={busy} className="max-w-full text-sm" />
        {value && (
          <button type="button" className="text-sm text-red-600" onClick={() => onChange('')}>
            Remove
          </button>
        )}
      </div>
      {busy && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
