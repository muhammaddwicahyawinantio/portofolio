import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { ResourceCrudPage } from '../components/ResourceCrudPage.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';

const splitCsv = (v: unknown) =>
  String(v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

function ChatLogsTab() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirmClear, setConfirmClear] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'chatlogs'],
    queryFn: () => adminApi.list('chatlogs', { limit: 30 }),
  });

  const deleteOne = useMutation({
    mutationFn: (id: string) => adminApi.remove('chatlogs', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chatlogs'] });
      toast.success('Log deleted');
    },
  });

  const clearAll = useMutation({
    mutationFn: () => adminApi.clearChatLogs(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chatlogs'] });
      setConfirmClear(false);
      toast.success('All chat logs cleared');
    },
  });

  const logs = query.data?.data || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="type-mono-sm uppercase text-gray-700">
          ANONYMOUS CONVERSATION LOGS (90-DAY TTL)
        </span>
        {logs.length > 0 && (
          <Button variant="subtle" size="sm" onClick={() => setConfirmClear(true)}>
            Clear all logs
          </Button>
        )}
      </div>

      <section className="bg-surface border border-line rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-bg">
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">USER MESSAGE</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">ASSISTANT REPLY</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">GUARDRAIL</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    {query.isLoading ? 'LOADING...' : 'NO CHAT LOGS YET'}
                  </td>
                </tr>
              ) : (
                logs.map((log: any) => (
                  <tr key={log._id} className="hover:bg-bg align-top">
                    <td className="px-4 py-3 text-sm text-ink max-w-xs">{log.userMessage}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-md">{log.assistantReply}</td>
                    <td className="px-4 py-3 type-mono-sm uppercase">
                      {log.flaggedGuardrail ? 'FLAGGED' : 'OK'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteOne.mutate(log._id)}
                        className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase hover:bg-ink hover:text-bg"
                      >
                        Del
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear All Chat Logs"
        message="Delete all anonymous conversation logs permanently?"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => clearAll.mutate()}
        isPending={clearAll.isPending}
      />
    </div>
  );
}

export function AdminChatbotPage() {
  const [tab, setTab] = useState('knowledge');

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <h1 className="type-headline-lg text-ink">Chatbot</h1>
        <div role="tablist" className="inline-flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'knowledge'}
            onClick={() => setTab('knowledge')}
            className={`px-4 py-1.5 rounded-full type-mono-sm uppercase border ${
              tab === 'knowledge'
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-ink border-line'
            }`}
          >
            Knowledge Base
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'logs'}
            onClick={() => setTab('logs')}
            className={`px-4 py-1.5 rounded-full type-mono-sm uppercase border ${
              tab === 'logs'
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-ink border-line'
            }`}
          >
            Chat Logs
          </button>
        </div>
      </div>

      {tab === 'knowledge' ? (
        <ResourceCrudPage
          resource="knowledge"
          title="Knowledge Documents"
          singularTitle="Document"
          columns={[
            { key: 'title', label: 'TITLE' },
            { key: 'category', label: 'CATEGORY' },
            {
              key: 'isActive',
              label: 'ACTIVE',
              render: (d) => (d.isActive ? 'ACTIVE' : 'DISABLED'),
            },
          ]}
          defaultValues={{
            title: '',
            category: 'general',
            content: '',
            tagsCsv: '',
            isActive: true,
          }}
          fromItem={(d) => ({ ...d, tagsCsv: (d.tags || []).join(', ') })}
          toPayload={({ tagsCsv, ...rest }) => ({ ...rest, tags: splitCsv(tagsCsv) })}
          fields={[
            { name: 'title', label: 'Title', required: true },
            {
              name: 'category',
              label: 'Category',
              type: 'select',
              options: [
                { value: 'general', label: 'General' },
                { value: 'services', label: 'Services' },
                { value: 'availability', label: 'Availability' },
                { value: 'faq', label: 'FAQ' },
                { value: 'technical', label: 'Technical' },
              ],
            },
            { name: 'content', label: 'Content (grounding facts)', type: 'textarea', rows: 6, required: true },
            { name: 'tagsCsv', label: 'Tags (comma separated)' },
            { name: 'isActive', label: 'Status', type: 'checkbox', checkboxLabel: 'Active for AI retrieval' },
          ]}
        />
      ) : (
        <ChatLogsTab />
      )}
    </div>
  );
}
