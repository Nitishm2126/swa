'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { FolderLock, Upload } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { formatINRFromPaise } from '@/lib/constants';

interface MaterialRow {
  id: string;
  slug: string;
  title: string;
  grade: number | null;
  price_paise: number;
  default_access_days: number;
  is_published: boolean;
  is_archived: boolean;
  storage_object_key: string | null;
  boards: { code: string } | null;
}

interface EntitlementRow {
  id: string;
  source: string;
  status: string;
  expires_at: string;
  profiles: { username: string; full_name: string } | null;
  materials: { title: string } | null;
}

export function AdminMaterialsPanel() {
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementRow[]>([]);
  const [views, setViews] = useState<
    Array<{
      id: string;
      page_number: number;
      viewed_at: string;
      material_title: string;
      username: string;
      full_name: string;
    }>
  >([]);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [grade, setGrade] = useState(10);
  const [boardCode, setBoardCode] = useState<'MATRIC' | 'CBSE'>('CBSE');
  const [priceRupees, setPriceRupees] = useState(149);
  const [accessDays, setAccessDays] = useState(90);

  const [grantUsername, setGrantUsername] = useState('');
  const [grantMaterialId, setGrantMaterialId] = useState('');
  const [grantDays, setGrantDays] = useState(90);
  const [grantNotes, setGrantNotes] = useState('WhatsApp payment verified');

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [mRes, eRes, vRes] = await Promise.all([
      fetch('/api/admin/materials'),
      fetch('/api/admin/entitlements'),
      fetch('/api/admin/materials/views'),
    ]);
    const mJson = (await mRes.json()) as { ok?: boolean; materials?: MaterialRow[] };
    const eJson = (await eRes.json()) as { ok?: boolean; entitlements?: EntitlementRow[] };
    const vJson = (await vRes.json()) as { ok?: boolean; views?: typeof views };
    if (mJson.ok && mJson.materials) {
      setMaterials(mJson.materials);
      if (!grantMaterialId && mJson.materials[0]) setGrantMaterialId(mJson.materials[0].id);
    }
    if (eJson.ok && eJson.entitlements) setEntitlements(eJson.entitlements);
    if (vJson.ok && vJson.views) setViews(vJson.views);
  }, [grantMaterialId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreateMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/materials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        slug,
        grade,
        board_code: boardCode,
        is_free: priceRupees === 0,
        price_rupees: priceRupees,
        default_access_days: accessDays,
        is_published: true,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not create material.');
      return;
    }
    setNotice(`Published material "${title}".`);
    setTitle('');
    setSlug('');
    await loadAll();
  }

  async function toggleMaterialFlag(
    id: string,
    patch: { is_published?: boolean; is_archived?: boolean },
    msg: string,
  ) {
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/materials', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (!res.ok) {
      setError('Could not update material status.');
      return;
    }
    setNotice(msg);
    await loadAll();
  }

  async function handleGrant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/entitlements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: grantUsername,
        material_id: grantMaterialId,
        source: 'MANUAL_WHATSAPP',
        access_days: grantDays,
        notes: grantNotes,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not grant access.');
      return;
    }
    setNotice(`Granted ${grantDays}-day access to @${grantUsername}.`);
    setGrantUsername('');
    await loadAll();
  }

  async function patchEntitlement(id: string, action: 'EXTEND' | 'REVOKE') {
    const res = await fetch('/api/admin/entitlements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entitlement_id: id, action, extend_days: 30 }),
    });
    if (res.ok) {
      setNotice(action === 'EXTEND' ? 'Extended access by 30 days.' : 'Entitlement revoked.');
      await loadAll();
    }
  }

  async function handlePdfUpload(materialId: string, file: File | undefined) {
    if (!file) return;
    setNotice(null);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/admin/materials/${materialId}/upload`, {
      method: 'POST',
      body: form,
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'PDF upload failed.');
      return;
    }
    setNotice('Uploaded PDF securely to the protected Skill Wings study library.');
    await loadAll();
  }

  return (
    <div className="space-y-8">
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateMaterial}
          className="surface-card space-y-4 rounded-[12px] p-5 sm:p-6"
        >
          <h2 className="text-[16px] font-semibold">Add E-Material</h2>
          <FormField id="mat-title" label="Material Title" required>
            <input
              id="mat-title"
              required
              placeholder="Title (e.g. 10th CBSE Maths Formula Sheet)"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slug) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, ''),
                  );
                }
              }}
              className="input-field"
            />
          </FormField>
          <FormField id="mat-slug" label="URL Slug" required>
            <input
              id="mat-slug"
              required
              placeholder="slug-name"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              className="input-field font-mono-num text-xs"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FormField id="mat-grade" label="Class / Grade">
              <select
                id="mat-grade"
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="input-field px-2"
              >
                {[7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    {g}th
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="mat-board" label="Education Board">
              <select
                id="mat-board"
                value={boardCode}
                onChange={(e) => setBoardCode(e.target.value as 'MATRIC' | 'CBSE')}
                className="input-field px-2"
              >
                <option value="CBSE">CBSE</option>
                <option value="MATRIC">Matric</option>
              </select>
            </FormField>
            <FormField id="mat-price" label="Price (₹)">
              <input
                id="mat-price"
                type="number"
                min={0}
                value={priceRupees}
                onChange={(e) => setPriceRupees(Number(e.target.value))}
                placeholder="149"
                className="input-field font-mono-num"
              />
            </FormField>
            <FormField id="mat-days" label="Validity (Days)">
              <input
                id="mat-days"
                type="number"
                min={1}
                value={accessDays}
                onChange={(e) => setAccessDays(Number(e.target.value))}
                placeholder="90"
                className="input-field font-mono-num"
              />
            </FormField>
          </div>
          <button
            type="submit"
            className="btn-press inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-4 text-sm font-medium text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
          >
            Publish Material
          </button>
        </form>

        <form onSubmit={handleGrant} className="surface-card space-y-4 rounded-[12px] p-5 sm:p-6">
          <h2 className="text-[16px] font-semibold">Grant Access (WhatsApp Verified)</h2>
          <FormField id="grant-user" label="Account Username" required>
            <input
              id="grant-user"
              required
              placeholder="Account username (e.g. arjun.10a)"
              value={grantUsername}
              onChange={(e) => setGrantUsername(e.target.value.toLowerCase())}
              className="input-field font-mono-num"
            />
          </FormField>
          <FormField id="grant-material" label="E-Material" required>
            <select
              id="grant-material"
              required
              value={grantMaterialId}
              onChange={(e) => setGrantMaterialId(e.target.value)}
              className="input-field"
            >
              {materials.length === 0 && <option value="">Add a material first</option>}
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({formatINRFromPaise(m.price_paise)})
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="grant-days" label="Access Validity (Days)">
              <input
                id="grant-days"
                type="number"
                min={1}
                value={grantDays}
                onChange={(e) => setGrantDays(Number(e.target.value))}
                placeholder="90"
                className="input-field font-mono-num"
              />
            </FormField>
            <FormField id="grant-notes" label="Verification Note">
              <input
                id="grant-notes"
                value={grantNotes}
                onChange={(e) => setGrantNotes(e.target.value)}
                placeholder="WhatsApp payment verified"
                className="input-field"
              />
            </FormField>
          </div>
          <button
            type="submit"
            disabled={!grantMaterialId}
            className="btn-press inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-4 text-sm font-medium text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)] disabled:opacity-50"
          >
            Grant Time-Limited Access
          </button>
        </form>
      </div>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold">
            Catalog Materials ({materials.length})
          </h2>
        </div>
        {materials.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderLock}
              title="No materials created yet"
              description="Publish your first E-material above and upload its protected PDF."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Grade / Board</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Protected PDF &amp; Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {materials.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-subtle)]/30">
                    <td className="px-5 py-3.5 font-semibold">{m.title}</td>
                    <td className="px-5 py-3.5 font-mono-num text-xs">
                      {m.grade ? `${m.grade}th` : 'All'} &middot; {m.boards?.code ?? 'ALL'}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs font-semibold">
                      {formatINRFromPaise(m.price_paise)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={m.is_published ? 'green' : 'gold'} mono>
                          {m.is_published ? 'Published' : 'Draft'}
                        </Badge>
                        {m.is_archived && (
                          <Badge tone="crimson" mono>
                            Archived
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="flex flex-wrap items-center gap-2 px-5 py-3.5">
                      <label className="btn-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]">
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        {m.storage_object_key ? 'Replace PDF' : 'Upload PDF'}
                        <input
                          type="file"
                          accept="application/pdf"
                          className="sr-only"
                          onChange={(e) => {
                            void handlePdfUpload(m.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleMaterialFlag(
                            m.id,
                            { is_published: !m.is_published },
                            m.is_published ? 'Material unpublished.' : 'Material published.',
                          )
                        }
                        className="rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        {m.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleMaterialFlag(
                            m.id,
                            { is_archived: !m.is_archived },
                            m.is_archived ? 'Material restored.' : 'Material archived.',
                          )
                        }
                        className="rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        {m.is_archived ? 'Restore' : 'Archive'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold">
            Active &amp; Past Entitlements ({entitlements.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Material</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3">Expires</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {entitlements.map((ent) => (
                <tr key={ent.id}>
                  <td className="px-5 py-3 font-mono-num text-xs">@{ent.profiles?.username}</td>
                  <td className="px-5 py-3 font-medium">{ent.materials?.title}</td>
                  <td className="px-5 py-3 font-mono-num text-xs">{ent.source}</td>
                  <td className="px-5 py-3 font-mono-num text-xs">
                    {new Date(ent.expires_at).toLocaleDateString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={ent.status === 'ACTIVE' ? 'green' : 'crimson'} mono>
                      {ent.status}
                    </Badge>
                  </td>
                  <td className="flex gap-2 px-5 py-3">
                    <button
                      type="button"
                      onClick={() => void patchEntitlement(ent.id, 'EXTEND')}
                      className="rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                    >
                      +30d
                    </button>
                    {ent.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void patchEntitlement(ent.id, 'REVOKE')}
                        className="rounded-md border border-[var(--brand-crimson)]/40 px-2.5 py-1 text-xs font-semibold text-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-soft)]"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {entitlements.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No entitlements granted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold">
            Recent Reader Activity ({views.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Time (IST)</th>
                <th className="px-5 py-3">Viewer</th>
                <th className="px-5 py-3">Material</th>
                <th className="px-5 py-3">Page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {views.map((v) => (
                <tr key={v.id}>
                  <td className="px-5 py-2.5 font-mono-num text-[var(--text-muted)]">
                    {new Date(v.viewed_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </td>
                  <td className="px-5 py-2.5">
                    {v.full_name}{' '}
                    <span className="font-mono-num text-[var(--text-muted)]">(@{v.username})</span>
                  </td>
                  <td className="px-5 py-2.5">{v.material_title}</td>
                  <td className="px-5 py-2.5 font-mono-num">p. {v.page_number}</td>
                </tr>
              ))}
              {views.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-5 text-center text-[var(--text-muted)]">
                    No material views logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
