import { useCallback, useEffect, useState } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Не вдалося виконати запит');
  return data;
}

export default function AppReleases() {
  const [files, setFiles] = useState([]);
  const [latest, setLatest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ fileId: '', version: '', versionCode: '', changelog: '' });

  const reload = useCallback(async (signal) => {
    setLoading(true); setError('');
    try {
      const [release, availableFiles] = await Promise.all([
        fetchApi('/app-releases/latest', { signal }).then(readResponse),
        fetchApi('/app-releases/files', { signal }).then(readResponse),
      ]);
      if (signal?.aborted) return;
      setLatest(release); setFiles(availableFiles);
    } catch (err) {
      if (!signal?.aborted) setError(err.message || 'Не вдалося прочитати сховище');
    } finally { if (!signal?.aborted) setLoading(false); }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const publish = async event => {
    event.preventDefault();
    if (publishing) return;
    setPublishing(true); setError('');
    try {
      const release = await fetchApi('/app-releases', {
        method: 'POST', body: JSON.stringify({ ...form, versionCode: Number(form.versionCode) }),
      }).then(readResponse);
      setLatest(release);
      setForm({ fileId: '', version: '', versionCode: '', changelog: '' });
      toast.success(`Версія ${release.version} доступна клієнтам`);
    } catch (err) { setError(err.message || 'Не вдалося опублікувати оновлення'); }
    finally { setPublishing(false); }
  };

  return <div className="container-fluid p-3 p-md-4" style={{ maxWidth: 900 }}>
    <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
      <h2 className="h4 mb-0">Оновлення Android</h2>
      <button className="btn btn-outline-secondary btn-sm" disabled={loading || publishing} onClick={() => reload()}>
        {loading ? 'Завантаження…' : 'Оновити список'}
      </button>
    </div>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    <div className="card mb-3"><div className="card-body">
      <div className="small text-secondary">Опублікована версія</div>
      <strong>{latest ? `${latest.version} · код ${latest.versionCode}` : 'Ще немає'}</strong>
      {latest && <p className="mb-0 mt-2" style={{ whiteSpace: 'pre-wrap' }}>{latest.changelog}</p>}
    </div></div>
    <form className="card" onSubmit={publish}><div className="card-body">
      <h3 className="h5">Нове оновлення</h3>
      <p className="small text-secondary">Завантажте новий APK у <a href="https://drive.google.com/drive/folders/16N9PY7eoaI-9zb8GqTPCgyvkijSEHT4H" target="_blank" rel="noreferrer">папку Drive</a>, зберігши попередній файл. Потім оновіть список і виберіть APK.</p>
      <fieldset disabled={publishing || loading}>
        <label className="form-label w-100">APK
          <select name="fileId" className="form-select mt-1" value={form.fileId} onChange={update} required>
            <option value="">Виберіть файл</option>
            {files.map(file => <option key={file.id} value={file.id}>{file.name} · {(file.size / 1048576).toFixed(1)} МБ</option>)}
          </select>
        </label>
        {!loading && !files.length && <p className="small text-secondary">У папці поки немає доступних APK.</p>}
        <div className="row g-3 mb-3">
          <label className="col-sm-6 form-label">Версія
            <input className="form-control mt-1" name="version" placeholder="2.2.0" value={form.version} onChange={update} required maxLength={40} pattern="[0-9]+\.[0-9]+\.[0-9]+([-+][a-zA-Z0-9.]+)?" />
          </label>
          <label className="col-sm-6 form-label">Код збірки (versionCode)
            <input className="form-control mt-1" name="versionCode" type="number" min={(latest?.versionCode || 0) + 1} max="2100000000" step="1" value={form.versionCode} onChange={update} required />
          </label>
        </div>
        <label className="form-label w-100">Що змінилось
          <textarea className="form-control mt-1" name="changelog" rows="4" maxLength={6000} value={form.changelog} onChange={update} required />
        </label>
        <p className="small text-secondary">Версія та код мають відповідати APK. Кожна нова збірка повинна мати більший код і той самий ключ підпису.</p>
        <button type="submit" className="btn btn-primary" disabled={!form.fileId || !form.changelog.trim()}>
          {publishing ? 'Перевірка APK і публікація…' : 'Опублікувати оновлення'}
        </button>
      </fieldset>
    </div></form>
  </div>;
}
