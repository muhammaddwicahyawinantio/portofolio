import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { useToast } from '../components/toastContext.js';

const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function AvailabilityForm({
  initial,
  onSave,
  isPending,
}: {
  initial: any;
  onSave: (payload: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState<any>(initial);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  function updateRule(dayOfWeek: number, patch: Record<string, unknown>) {
    setForm((prev: any) => ({
      ...prev,
      weeklyRules: prev.weeklyRules.map((r: any) =>
        r.dayOfWeek === dayOfWeek ? { ...r, ...patch } : r
      ),
    }));
  }

  function addBlockedDate() {
    if (!newBlockedDate) return;
    if (!form.blockedDates.includes(newBlockedDate)) {
      setForm((prev: any) => ({
        ...prev,
        blockedDates: [...prev.blockedDates, newBlockedDate].sort(),
      }));
    }
    setNewBlockedDate('');
  }

  function removeBlockedDate(dateStr: string) {
    setForm((prev: any) => ({
      ...prev,
      blockedDates: prev.blockedDates.filter((d: string) => d !== dateStr),
    }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSave({
      timezone: form.timezone,
      slotDurationMin: Number(form.slotDurationMin),
      bufferMin: Number(form.bufferMin),
      maxDaysAhead: Number(form.maxDaysAhead),
      weeklyRules: form.weeklyRules,
      blockedDates: form.blockedDates,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md max-w-3xl">
      <section className="bg-surface border border-line rounded p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="av-tz" className="type-mono-sm uppercase text-gray-700">
            TIMEZONE
          </label>
          <input
            id="av-tz"
            value={form.timezone}
            onChange={(e) => setForm((f: any) => ({ ...f, timezone: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-dur" className="type-mono-sm uppercase text-gray-700">
            SLOT (MIN)
          </label>
          <input
            id="av-dur"
            type="number"
            min={15}
            max={120}
            value={form.slotDurationMin}
            onChange={(e) => setForm((f: any) => ({ ...f, slotDurationMin: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-buf" className="type-mono-sm uppercase text-gray-700">
            BUFFER (MIN)
          </label>
          <input
            id="av-buf"
            type="number"
            min={0}
            max={60}
            value={form.bufferMin}
            onChange={(e) => setForm((f: any) => ({ ...f, bufferMin: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-days" className="type-mono-sm uppercase text-gray-700">
            MAX DAYS AHEAD
          </label>
          <input
            id="av-days"
            type="number"
            min={1}
            max={180}
            value={form.maxDaysAhead}
            onChange={(e) => setForm((f: any) => ({ ...f, maxDaysAhead: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
          />
        </div>
      </section>

      <section className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-3">
        <span className="type-mono-sm uppercase text-gray-700">WEEKLY SCHEDULE (WITA)</span>
        <div className="divide-y divide-line">
          {form.weeklyRules.map((rule: any) => (
            <div key={rule.dayOfWeek} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2.5 w-36 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) => updateRule(rule.dayOfWeek, { enabled: e.target.checked })}
                  className="w-4 h-4 accent-ink"
                />
                <span className="text-sm font-medium text-ink">{DAY_LABELS[rule.dayOfWeek]}</span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="time"
                  disabled={!rule.enabled}
                  value={rule.startTime}
                  onChange={(e) => updateRule(rule.dayOfWeek, { startTime: e.target.value })}
                  className="bg-bg border border-line rounded px-2.5 py-1.5 type-mono-sm disabled:opacity-40"
                />
                <span className="type-mono-sm text-gray-500">—</span>
                <input
                  type="time"
                  disabled={!rule.enabled}
                  value={rule.endTime}
                  onChange={(e) => updateRule(rule.dayOfWeek, { endTime: e.target.value })}
                  className="bg-bg border border-line rounded px-2.5 py-1.5 type-mono-sm disabled:opacity-40"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-3">
        <span className="type-mono-sm uppercase text-gray-700">BLOCKED DATES</span>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={newBlockedDate}
            onChange={(e) => setNewBlockedDate(e.target.value)}
            className="bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
          />
          <Button variant="secondary" size="sm" onClick={addBlockedDate}>
            + Block date
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {form.blockedDates.length === 0 ? (
            <span className="type-mono-sm text-gray-500">NO BLOCKED DATES</span>
          ) : (
            form.blockedDates.map((d: string) => (
              <span
                key={d}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-line bg-bg type-mono-sm"
              >
                {d}
                <button
                  type="button"
                  onClick={() => removeBlockedDate(d)}
                  aria-label={`Unblock ${d}`}
                  className="hover:opacity-60"
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
      </section>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving...' : 'Save availability'}
        </Button>
      </div>
    </form>
  );
}

export function AdminAvailabilityPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: ['admin', 'availability'],
    queryFn: async () => (await adminApi.getAvailability()).data,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.putAvailability(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'availability'] });
      toast.success('Availability rules saved');
    },
    onError: (err: Error) => toast.error(err.message || 'Save failed'),
  });

  return (
    <div className="flex flex-col gap-gutter-md">
      <h1 className="type-headline-lg text-ink">Availability</h1>
      {query.isLoading || !query.data ? (
        <span className="type-mono-sm text-gray-500">LOADING...</span>
      ) : (
        <AvailabilityForm
          key={query.data.updatedAt || 'loaded'}
          initial={query.data}
          onSave={(payload: Record<string, unknown>) => saveMutation.mutate(payload)}
          isPending={saveMutation.isPending}
        />
      )}
    </div>
  );
}
