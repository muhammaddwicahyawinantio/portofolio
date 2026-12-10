import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';

export function AdminMessagesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const query = useQuery({
    queryKey: ['admin', 'messages', { status }],
    queryFn: () => adminApi.list('messages', { status, limit: 25 }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      adminApi.update('messages', id, body),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setSelected(res.data);
      toast.success('Message updated');
    },
    onError: (err: Error) => toast.error(err.message || 'Update failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.remove('messages', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setDeleteTarget(null);
      setSelected(null);
      toast.success('Message deleted');
    },
    onError: (err: Error) => toast.error(err.message || 'Delete failed'),
  });

  const items: any[] = query.data?.data || [];

  function openMessage(msg: any) {
    setSelected(msg);
    if (!msg.isRead) {
      updateMutation.mutate({ id: msg._id, body: { isRead: true } });
    }
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-headline-lg text-ink">Messages</h1>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter messages"
          className="bg-surface border border-line rounded-full px-4 py-2 type-mono-sm uppercase text-ink"
        >
          <option value="all">ALL STATUS</option>
          <option value="new">NEW</option>
          <option value="replied">REPLIED</option>
          <option value="archived">ARCHIVED</option>
        </select>
      </header>

      <section className="bg-surface border border-line rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-bg">
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">SENDER</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">SUBJECT</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">STATUS</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    {query.isLoading ? 'LOADING...' : 'INBOX IS EMPTY'}
                  </td>
                </tr>
              ) : (
                items.map((msg: any) => (
                  <tr key={msg._id} className="hover:bg-bg">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {!msg.isRead && <span className="w-2 h-2 rounded-full bg-ink shrink-0" />}
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-ink">{msg.name}</span>
                          <span className="type-mono-sm text-gray-500">{msg.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-ink">{msg.subject}</td>
                    <td className="px-4 py-3 type-mono-sm uppercase text-gray-700">{msg.status}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openMessage(msg)}
                          className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase hover:bg-ink hover:text-bg"
                        >
                          Read
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(msg)}
                          className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase text-gray-700 hover:bg-ink hover:text-bg"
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
      </section>

      <SlideOverDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow="MESSAGE DETAIL"
        title={selected?.subject || ''}
        footer={
          selected && (
            <>
              <Button
                variant="subtle"
                size="sm"
                onClick={() =>
                  updateMutation.mutate({ id: selected._id, body: { status: 'archived' } })
                }
              >
                Archive
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  updateMutation.mutate({ id: selected._id, body: { status: 'replied' } })
                }
              >
                Mark Replied
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="border-b border-line pb-3 flex flex-col gap-1">
              <span className="text-sm font-medium text-ink">{selected.name}</span>
              <a href={`mailto:${selected.email}`} className="type-mono-sm text-gray-700 underline">
                {selected.email}
              </a>
            </div>
            <p className="text-base text-ink whitespace-pre-wrap">{selected.body}</p>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Message"
        message="Permanently remove this message from inbox?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
