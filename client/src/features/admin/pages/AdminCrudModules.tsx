import { ResourceCrudPage } from '../components/ResourceCrudPage.jsx';

const splitCsv = (v: unknown) =>
  String(v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export function AdminExperiencePage() {
  return (
    <ResourceCrudPage
      resource="experiences"
      title="Experience"
      singularTitle="Experience"
      statusOptions={[
        { value: 'all', label: 'ALL STATUS' },
        { value: 'published', label: 'PUBLISHED' },
        { value: 'draft', label: 'DRAFT' },
      ]}
      columns={[
        { key: 'role', label: 'ROLE' },
        { key: 'company', label: 'COMPANY' },
        { key: 'periodLabel', label: 'PERIOD' },
        { key: 'status', label: 'STATUS' },
      ]}
      defaultValues={{
        role: '',
        company: '',
        location: '',
        periodLabel: '',
        summary: '',
        description: '',
        stackCsv: '',
        order: 0,
        status: 'published',
      }}
      fromItem={(item) => ({ ...item, stackCsv: (item.stack || []).join(', ') })}
      toPayload={({ stackCsv, ...rest }) => ({
        ...rest,
        order: Number(rest.order) || 0,
        stack: splitCsv(stackCsv),
      })}
      fields={[
        { name: 'role', label: 'Role', type: 'localized', required: true },
        { name: 'company', label: 'Company', required: true },
        { name: 'location', label: 'Location' },
        { name: 'periodLabel', label: 'Period Label', required: true, placeholder: '2023 — PRESENT' },
        { name: 'summary', label: 'Summary', type: 'localized', required: true },
        { name: 'description', label: 'Detailed Description', type: 'localized-textarea' },
        { name: 'stackCsv', label: 'Stack (comma separated)' },
        { name: 'order', label: 'Order', type: 'number' },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          options: [
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
          ],
        },
      ]}
    />
  );
}

export function AdminEducationPage() {
  return (
    <ResourceCrudPage
      resource="education"
      title="Education"
      singularTitle="Education"
      columns={[
        { key: 'title', label: 'TITLE' },
        { key: 'institution', label: 'INSTITUTION' },
        { key: 'kind', label: 'KIND' },
        { key: 'periodLabel', label: 'PERIOD' },
      ]}
      defaultValues={{
        institution: '',
        title: '',
        kind: 'degree',
        periodLabel: '',
        description: '',
        order: 0,
        status: 'published',
      }}
      toPayload={(v) => ({ ...v, order: Number(v.order) || 0 })}
      fields={[
        { name: 'title', label: 'Degree / Role', type: 'localized', required: true },
        { name: 'institution', label: 'Institution', required: true },
        {
          name: 'kind',
          label: 'Kind',
          type: 'select',
          options: [
            { value: 'degree', label: 'Degree' },
            { value: 'organization', label: 'Organization' },
            { value: 'certification', label: 'Certification' },
          ],
        },
        { name: 'periodLabel', label: 'Period Label', required: true },
        { name: 'description', label: 'Description', type: 'localized-textarea', rows: 3 },
        { name: 'order', label: 'Order', type: 'number' },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          options: [
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
          ],
        },
      ]}
    />
  );
}

export function AdminSkillsPage() {
  return (
    <ResourceCrudPage
      resource="skills"
      title="Skills"
      singularTitle="Skill"
      columns={[
        {
          key: 'icon',
          label: 'LOGO',
          render: (item) => {
            const raw = String(item.icon || '').trim();
            const slug = raw || String(item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const src =
              raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')
                ? raw
                : `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${slug}.svg`;
            return (
              <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-line bg-bg">
                <img src={src} alt="" className="h-4 w-4 object-contain" />
              </span>
            );
          },
        },
        { key: 'name', label: 'NAME' },
        { key: 'group', label: 'GROUP' },
        { key: 'level', label: 'LEVEL' },
        {
          key: 'showInMarquee',
          label: 'MARQUEE',
          render: (item) => (item.showInMarquee ? 'YES' : 'NO'),
        },
      ]}
      defaultValues={{
        name: '',
        group: 'frontend',
        level: 'proficient',
        icon: '',
        order: 0,
        showInMarquee: false,
      }}
      toPayload={(v) => ({ ...v, order: Number(v.order) || 0 })}
      fields={[
        { name: 'name', label: 'Skill Name', required: true },
        {
          name: 'group',
          label: 'Group',
          type: 'select',
          options: [
            { value: 'frontend', label: 'Frontend' },
            { value: 'backend', label: 'Backend' },
            { value: 'database', label: 'Database' },
            { value: 'tools', label: 'Tools' },
          ],
        },
        {
          name: 'level',
          label: 'Level',
          type: 'select',
          options: [
            { value: 'core', label: 'Core' },
            { value: 'proficient', label: 'Proficient' },
            { value: 'familiar', label: 'Familiar' },
          ],
        },
        {
          name: 'icon',
          label: 'Logo SVG URL or SimpleIcons Slug (e.g. react, figma, docker)',
        },
        { name: 'order', label: 'Order', type: 'number' },
        { name: 'showInMarquee', label: 'Marquee', type: 'checkbox', checkboxLabel: 'Show in landing marquee' },
      ]}
    />
  );
}

export function AdminCreativePage() {
  return (
    <ResourceCrudPage
      resource="creative"
      title="Creative"
      singularTitle="Creative Item"
      columns={[
        { key: 'title', label: 'TITLE' },
        { key: 'kind', label: 'KIND' },
        { key: 'routePath', label: 'ROUTE' },
        { key: 'status', label: 'STATUS' },
      ]}
      defaultValues={{
        title: '',
        slug: '',
        kind: 'game',
        summary: '',
        routePath: '/game',
        thumbnailUrl: '',
        order: 0,
        status: 'published',
      }}
      toPayload={({ slug, ...rest }) => ({
        ...rest,
        ...(slug?.trim() ? { slug: slug.trim() } : {}),
        order: Number(rest.order) || 0,
      })}
      fields={[
        { name: 'title', label: 'Title', type: 'localized', required: true },
        { name: 'slug', label: 'Slug (optional)' },
        {
          name: 'kind',
          label: 'Kind',
          type: 'select',
          options: [
            { value: 'game', label: 'Game' },
            { value: '3d', label: '3D' },
            { value: 'experiment', label: 'Experiment' },
          ],
        },
        { name: 'routePath', label: 'Route Path', required: true },
        {
          name: 'thumbnailUrl',
          label: 'Thumbnail URL (e.g. /rive-game/thumbnail-studio-run.png)',
        },
        { name: 'summary', label: 'Summary', type: 'localized-textarea', rows: 3 },
        { name: 'order', label: 'Order', type: 'number' },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          options: [
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
          ],
        },
      ]}
    />
  );
}
