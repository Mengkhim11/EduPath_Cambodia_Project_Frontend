import React from 'react';

export const emptyUniversityForm = {
  type: 'public',
  currency: 'USD',
  tuitionPeriod: 'year',
};

const groups = [
  ['University profile', [
    { name: 'name', label: 'University name', required: true, max: 200 },
    { name: 'shortName', label: 'Short name', max: 30, placeholder: 'e.g. RUPP' },
    { name: 'type', label: 'Institution type', required: true, options: [['public', 'Public'], ['private', 'Private']] },
    { name: 'province', label: 'Province or capital', required: true, max: 100, placeholder: 'e.g. Phnom Penh' },
    { name: 'address', label: 'Campus address', max: 500, full: true },
    { name: 'description', label: 'University overview', required: true, max: 5000, rows: 3, full: true },
  ]],
  ['Contact and sources', [
    { name: 'website', label: 'Official website', type: 'url', max: 500 },
    { name: 'sourceUrl', label: 'Source for this information', type: 'url', max: 500 },
    { name: 'email', label: 'Contact email', type: 'email', max: 150 },
    { name: 'phone', label: 'Contact phone', type: 'tel', max: 50 },
  ]],
  ['Admissions and tuition', [
    { name: 'admissionRequirements', label: 'Admission requirements', rows: 3, max: 5000, full: true },
    { name: 'tuitionMin', label: 'Minimum tuition', type: 'number', min: 0, limit: 99999999.99, step: '0.01' },
    { name: 'tuitionMax', label: 'Maximum tuition', type: 'number', min: 0, limit: 99999999.99, step: '0.01' },
    { name: 'currency', label: 'Currency', options: [['USD', 'USD'], ['KHR', 'KHR']] },
    { name: 'tuitionPeriod', label: 'Tuition period', options: [['year', 'Per year'], ['semester', 'Per semester'], ['program', 'Full program']] },
    { name: 'departments', label: 'Departments', rows: 3, max: 3000, placeholder: 'One department per line' },
    { name: 'facilities', label: 'Facilities', rows: 3, max: 3000, placeholder: 'One facility per line' },
  ]],
  ['Campus media and map', [
    { name: 'imageUrl', label: 'Campus image URL or local asset path', max: 500 },
    { name: 'logoUrl', label: 'University logo URL or local asset path', max: 500 },
    { name: 'latitude', label: 'Latitude', type: 'number', min: -90, limit: 90, step: '0.0000001' },
    { name: 'longitude', label: 'Longitude', type: 'number', min: -180, limit: 180, step: '0.0000001' },
  ]],
];

export function universityToForm(university) {
  const fields = groups.flatMap(([, groupFields]) => groupFields);
  return Object.fromEntries(fields.map(({ name }) => {
    const value = university[name];
    const text = Array.isArray(value)
      ? value.filter((entry) => typeof entry === 'string').join('\n')
      : typeof value === 'object' ? '' : String(value ?? '');
    return [name, text];
  }));
}

export function UniversityFormFields({ values, onChange, disabled, editing = false }) {
  return groups.map(([title, fields]) => (
    <fieldset key={title} disabled={disabled} className="rounded-xl border border-[#e2ebf3] p-4">
      <legend className="px-2 text-sm font-semibold text-[#071b38]">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(({ name, label, required, max, type, min, limit, step, rows, full, options, placeholder }) => {
          const props = {
            value: values[name] ?? '',
            onChange: (event) => onChange(name, event.target.value),
            required: required && !(editing && name === 'description' && !values.description),
            className: 'w-full rounded-xl border border-[#e2ebf3] bg-white px-3 py-2 text-sm text-[#071b38]',
          };
          return (
            <label key={name} className={full ? 'sm:col-span-2' : undefined}>
              <span className="mb-1 block text-sm font-medium text-[#45617e]">{label}{required && ' *'}</span>
              {options ? (
                <select {...props}>
                  {props.value && !options.some(([value]) => value === props.value) && (
                    <option value={props.value}>{props.value}</option>
                  )}
                  {options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
                </select>
              ) : rows ? (
                <textarea {...props} rows={rows} maxLength={max} placeholder={placeholder} />
              ) : (
                <input {...props} type={type ?? 'text'} maxLength={max} min={min} max={limit}
                  step={step} placeholder={placeholder} />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  ));
}
