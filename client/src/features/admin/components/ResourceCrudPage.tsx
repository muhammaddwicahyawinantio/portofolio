import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from './SlideOverDrawer.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { LocalizedField } from './LocalizedField.jsx';
import { getLocalized } from '../../../lib/i18n.js';
import { useToast } from './toastContext.js';

export interface ResourceColumn {
  key: string;
  label: string;
  render?: (item: any) => ReactNode;
}

export interface ResourceField {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  checkboxLabel?: string;
  options?: Array<{ value: string; label: string }>;
  rows?: number;
}

export interface ResourceCrudPageProps {
  resource: string;
  title: string;
  singularTitle: string;
  columns: ResourceColumn[];
  fields: ResourceField[];
  defaultValues: Record<string, any>;
  statusOptions?: Array<{ value: string; label: string }>;
  toPayload?: (v: Record<string, any>) => Record<string, any>;
  fromItem?: (item: any) => Record<string, any>;
}

/**
 * Reusable Swiss Monochrome table + search + pagination + slide-over drawer CRUD page.
 */
export function ResourceCrudPage({
  resource,
  title,
  singularTitle,
  columns,
  fields,
  defaultValues,
  statusOptions,
  toPayload = (v) => v,
  fromItem = (item) => item,
}: ResourceCrudPageProps) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formState, setFormState] = useState<Record<string, any>>(defaultValues);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const listQuery = useQuery({
    queryKey: ['admin', resource, { page, search, status }],
    queryFn: () => adminApi.list(resource, { page, limit: 10, q: search, status }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, any>) =>
      editingItem
        ? adminApi.update(resource, editingItem._id, payload)
        : adminApi.create(resource, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', resource] });
      queryClient.invalidateQueries({ queryKey: ['public', resource] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      toast.success(editingItem ? `${singularTitle} updated` : `${singularTitle} created`);
      setDrawerOpen(false);
    },
    onError: (err: Error) => toast.error(err.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.remove(resource, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', resource] });
      queryClient.invalidateQueries({ queryKey: ['public', resource] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      toast.success(`${singularTitle} deleted`);
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message || 'Delete failed'),
  });

  const items: any[] = listQuery.data?.data || [];
  const meta = (listQuery.data?.meta || { page: 1, total: items.length, totalPages: 1 }) as {
    page: number;
    total: number;
    totalPages: number;
  };

  function openCreate() {
    setEditingItem(null);
    setFormState(defaultValues);
    setDrawerOpen(true);
  }

  function openEdit(item: any) {
    setEditingItem(item);
    setFormState({ ...defaultValues, ...fromItem(item) });
    setDrawerOpen(true);
  }

  function handleFieldChange(name: string, value: unknown) {
    setFormState((prev) => ({ ...prev, [name]: value }));
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    saveMutation.mutate(toPayload(formState));
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
          <div className="w-full sm:w-56">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={`Search ${title.toLowerCase()}...`}
              aria-label={`Search ${title}`}
              className="adm-input"
            />
          </div>

          {statusOptions && (
            <div className="w-full sm:w-44">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter status"
                className="adm-select"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button onClick={openCreate} size="md" className="w-full sm:w-auto">
            + New {singularTitle.toLowerCase()}
          </Button>
        </div>
      </header>

      <section className="adm-pane overflow-hidden flex flex-col">
        <div className="overflow-x-auto adm-scroll">
          <table className="w-full min-w-[520px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--adm-line)] bg-[var(--adm-surface-2)]">
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 adm-mono text-[11px] uppercase adm-muted">
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 adm-mono text-[11px] uppercase adm-muted text-right">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--adm-line)]">
              {listQuery.isLoading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-8 text-center adm-mono text-xs adm-faint">
                    LOADING...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-8 text-center adm-mono text-xs adm-faint">
                    NO RECORDS FOUND
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id} className="adm-row">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-sm">
                        {col.render
                          ? col.render(item)
                          : typeof item[col.key] === 'object' && item[col.key] !== null
                            ? getLocalized(item[col.key], 'en')
                            : item[col.key]}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--adm-line-2)] bg-[var(--adm-glass-2)] adm-mono text-[11px] uppercase hover:bg-[var(--adm-pill)] hover:text-[var(--adm-on-pill)] transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--adm-line-2)] bg-transparent adm-mono text-[11px] uppercase adm-muted hover:bg-[var(--adm-pill)] hover:text-[var(--adm-on-pill)] transition-colors"
                        >
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[var(--adm-line)] flex flex-wrap items-center justify-between gap-4">
          <span className="adm-mono text-[11px] uppercase adm-muted">
            PAGE {meta.page} OF {meta.totalPages} · {meta.total} TOTAL
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="adm-btn adm-btn-sm disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="adm-btn adm-btn-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow={editingItem ? `EDIT ${singularTitle.toUpperCase()}` : `NEW ${singularTitle.toUpperCase()}`}
        title={
          editingItem
            ? getLocalized(formState.title, 'en') ||
              getLocalized(formState.name, 'en') ||
              getLocalized(formState.role, 'en') ||
              singularTitle
            : `Create ${singularTitle}`
        }
        footer={
          <>
            <Button variant="subtle" size="sm" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={`crud-form-${resource}`}
              size="sm"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </>
        }
      >
        <form id={`crud-form-${resource}`} onSubmit={handleSave} className="flex flex-col gap-4">
          {fields.map((field) =>
            field.type === 'localized' || field.type === 'localized-textarea' ? (
              <LocalizedField
                key={field.name}
                label={field.label}
                value={formState[field.name]}
                multiline={field.type === 'localized-textarea'}
                rows={field.rows || 4}
                required={field.required}
                placeholder={field.placeholder}
                onChange={(next) => handleFieldChange(field.name, next)}
              />
            ) : (
            <div key={field.name} className="flex flex-col gap-1.5">
              <label htmlFor={`f-${field.name}`} className="type-mono-sm uppercase text-gray-700">
                {field.label}
              </label>

              {field.type === 'textarea' ? (
                <textarea
                  id={`f-${field.name}`}
                  rows={field.rows || 4}
                  required={field.required}
                  value={formState[field.name] ?? ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  className="adm-textarea w-full"
                />
              ) : field.type === 'select' ? (
                <select
                  id={`f-${field.name}`}
                  value={formState[field.name] ?? ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  className="adm-select w-full"
                >
                  {(field.options || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === 'checkbox' ? (
                <label className="inline-flex items-center gap-2.5 min-h-[38px] text-sm cursor-pointer">
                  <input
                    id={`f-${field.name}`}
                    type="checkbox"
                    checked={Boolean(formState[field.name])}
                    onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                    className="w-4 h-4 accent-[var(--adm-pill)]"
                  />
                  <span>{field.checkboxLabel || field.label}</span>
                </label>
              ) : (
                <input
                  id={`f-${field.name}`}
                  type={field.type || 'text'}
                  required={field.required}
                  value={formState[field.name] ?? ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  className="adm-input w-full"
                />
              )}
            </div>
            )
          )}
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${singularTitle}`}
        message="This action cannot be undone. Are you sure you want to permanently remove this record?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
