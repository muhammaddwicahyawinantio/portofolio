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
        { name: 'role', label: 'Role', required: true },
        { name: 'company', label: 'Company', required: true },
        { name: 'location', label: 'Location' },
        { name: 'periodLabel', label: 'Period Label', required: true, placeholder: '2023 — PRESENT' },
        { name: 'summary', label: 'Summary', required: true },
        { name: 'description', label: 'Detailed Description', type: 'textarea' },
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
        { name: 'title', label: 'Degree / Role', required: true },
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
        { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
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
        { name: 'icon', label: 'Icon Key' },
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
        routePath: '/creative/game',
        order: 0,
        status: 'published',
      }}
      toPayload={({ slug, ...rest }) => ({
        ...rest,
        ...(slug?.trim() ? { slug: slug.trim() } : {}),
        order: Number(rest.order) || 0,
      })}
      fields={[
        { name: 'title', label: 'Title', required: true },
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
        { name: 'summary', label: 'Summary', type: 'textarea', rows: 3 },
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
