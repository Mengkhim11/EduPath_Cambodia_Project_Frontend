import React from 'react';

const choices = (...items) => items.map(item => [item, item.replaceAll('_', ' ')]);
const scholarship = [
  ['title', 'Scholarship title', 'text', true, 255], ['provider', 'Provider', 'text', false, 255],
  ['country', 'Country', 'text', false, 100], ['university_id', 'University', 'university'],
  ['funding_type', 'Funding type', choices('full', 'partial', 'tuition_only', 'stipend'), true],
  ['degree_level', 'Degree level', choices('associate', 'bachelor', 'master', 'phd')],
  ['deadline', 'Deadline', 'date'], ['application_link', 'Official application link', 'url', false, 500],
  ['status', 'Status', choices('active', 'inactive', 'pending', 'expired'), true],
  ['eligibility', 'Eligibility', 'textarea'], ['description', 'Description', 'textarea'],
];
const event = [
  ['title', 'Event title', 'text', true, 255], ['university_id', 'Organizing university', 'university', true],
  ['event_type', 'Event type', choices('workshop', 'seminar', 'open_house', 'webinar', 'fair', 'other'), true],
  ['start_datetime', 'Starts (Cambodia time)', 'datetime-local', true], ['end_datetime', 'Ends (Cambodia time)', 'datetime-local'],
  ['location', 'Venue or online location', 'text', false, 255],
  ['status', 'Status', choices('active', 'inactive', 'pending', 'cancelled'), true],
  ['registration_enabled', 'Allow student registration', 'checkbox'], ['description', 'Description', 'textarea'],
];
const major = [
  ['name', 'Major name', 'text', true, 150], ['degreeLevel', 'Degree level', 'text', false, 50],
  ['universityIds', 'Universities offering this major', 'universities'], ['description', 'Description', 'textarea'],
];
const groups = { scholarships: scholarship, events: event, majors: major };
const defaults = { funding_type: 'full', event_type: 'workshop', status: 'active', registration_enabled: true };

function toCambodiaLocal(value) {
  return value ? new Date(new Date(value).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16) : '';
}

export function catalogFormValues(type, record = null) {
  return Object.fromEntries(groups[type].map(([key, , kind]) => {
    let value = record ? record[key] : defaults[key];
    if (kind === 'datetime-local') value = toCambodiaLocal(value);
    if (kind === 'universities') value = (record?.universities || []).map(school => String(school.id));
    if (kind === 'university' && value) value = String(value);
    return [key, value ?? ''];
  }));
}

export function catalogPayload(type, values) {
  return Object.fromEntries(groups[type].map(([key, , kind]) => {
    const value = values[key];
    if (kind === 'datetime-local') return [key, value ? value + ':00+07:00' : null];
    if (kind === 'university') return [key, value ? Number(value) : null];
    if (kind === 'universities') return [key, value.map(Number)];
    return [key, value === '' ? null : value];
  }));
}

export function AdminCatalogForm({ type, values, onChange, universities, disabled }) {
  const universityChoices = universities.map(school => [school.id, school.name]);
  return <div className="grid gap-4 sm:grid-cols-2">{groups[type].map(([key, name, kind, required, maxLength]) => {
    const multiple = kind === 'universities';
    const options = kind === 'university' || multiple ? universityChoices : Array.isArray(kind) ? kind : null;
    const props = { id: 'catalog-' + key, required, disabled, value: values[key] ?? '',
      onChange: event => onChange(key, multiple ? [...event.target.selectedOptions].map(option => option.value)
        : kind === 'checkbox' ? event.target.checked : event.target.value),
      className: 'mt-1 w-full rounded-10 border border-[#e2ebf3] p-2 text-sm' };
    return <label className={kind === 'textarea' || multiple ? 'sm:col-span-2' : ''} key={key}>
      <span className="text-sm font-semibold">{name}{required ? ' *' : ''}</span>
      {options ? <select {...props} multiple={multiple} size={multiple ? 5 : undefined}>
        {!multiple && <option value="">{required ? 'Select an option' : 'None'}</option>}
        {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select> : kind === 'textarea' ? <textarea {...props} rows={3} maxLength={maxLength} />
        : kind === 'checkbox' ? <input id={props.id} disabled={disabled} className="ml-3" type="checkbox" checked={Boolean(values[key])} onChange={props.onChange} />
        : <input {...props} type={kind} maxLength={maxLength} />}
    </label>;
  })}</div>;
}
