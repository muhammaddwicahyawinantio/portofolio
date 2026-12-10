import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';

function formatWita(iso: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Makassar',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<any>(null);
  const [meetingUrl, setMeetingUrl] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [nextStatus, setNextStatus] = useState('approved');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const query = useQuery({
    queryKey: ['admin', 'bookings', { statusFilter }],
    queryFn: () => adminApi.list('bookings', { status: statusFilter, limit: 25 }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      adminApi.update('bookings', id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setSelected(null);
      toast.success('Booking updated');
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to update booking'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.remove('bookings', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setDeleteTarget(null);
      toast.success('Booking deleted');
    },
    onError: (err: Error) => toast.error(err.message || 'Delete failed'),
  });

  const items: any[] = query.data?.data || [];

  function openBooking(b: any) {
    setSelected(b);
    setNextStatus(b.status || 'pending');
    setMeetingUrl(b.meetingUrl || '');
    setAdminNote(b.adminNote || '');
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    updateMutation.mutate({
      id: selected._id,
      body: {
        status: nextStatus,
        meetingUrl: meetingUrl.trim(),
        adminNote: adminNote.trim(),
      },
    });
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-headline-lg text-ink">Bookings</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter bookings"
          className="bg-surface border border-line rounded-full px-4 py-2 type-mono-sm uppercase text-ink"
        >
          <option value="all">ALL STATUS</option>
          <option value="pending">PENDING</option>
          <option value="approved">APPROVED</option>
          <option value="declined">DECLINED</option>
          <option value="cancelled">CANCELLED</option>
        </select>
      </header>

      <section className="bg-surface border border-line rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-bg">
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">SLOT (WITA)</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">GUEST</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">TOPIC</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">STATUS</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    {query.isLoading ? 'LOADING...' : 'NO BOOKINGS FOUND'}
                  </td>
                </tr>
              ) : (
                items.map((b) => (
                  <tr key={b._id} className="hover:bg-bg">
                    <td className="px-4 py-3 type-mono-sm text-ink">{formatWita(b.start)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-ink">{b.name}</span>
                        <span className="type-mono-sm text-gray-500">
                          {b.email} · {b.visitorTimezone}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-ink">{b.topic}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          b.status === 'approved'
                            ? 'px-2.5 py-0.5 rounded-full bg-ink text-bg type-mono-sm uppercase'
                            : 'px-2.5 py-0.5 rounded-full border border-line bg-surface text-ink type-mono-sm uppercase'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBooking(b)}
                          className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase hover:bg-ink hover:text-bg"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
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
        eyebrow="MANAGE BOOKING"
        title={selected?.name || ''}
        footer={
          <>
            <Button variant="subtle" size="sm" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="booking-manage-form"
              size="sm"
              disabled={updateMutation.isPending}
            >
              Save
            </Button>
          </>
        }
      >
        {selected && (
          <form id="booking-manage-form" onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="border border-line rounded p-3 bg-bg flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-700">
                {formatWita(selected.start)} WITA
              </span>
              <span className="text-sm text-ink">{selected.topic}</span>
              <span className="type-mono-sm text-gray-500">
                {selected.email} · {selected.visitorTimezone}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="bk-status" className="type-mono-sm uppercase text-gray-700">
                STATUS
              </label>
              <select
                id="bk-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="declined">Declined</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="bk-url" className="type-mono-sm uppercase text-gray-700">
                MEETING URL (MEET / ZOOM)
              </label>
              <input
                id="bk-url"
                type="url"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="bk-note" className="type-mono-sm uppercase text-gray-700">
                ADMIN NOTE
              </label>
              <textarea
                id="bk-note"
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
              />
            </div>
          </form>
        )}
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Booking"
        message="Remove this booking record permanently?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
