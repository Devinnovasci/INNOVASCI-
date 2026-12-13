import {
  approveTechnologyTransfer,
  deleteBranchRecord,
  saveBranchRecord,
} from "@/app/branch-record-actions";
import { StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "@/app/ui";

export type RecordField = {
  name: string;
  label: string;
  kind?: "text" | "textarea" | "number" | "date" | "checkbox" | "select" | "list" | "json";
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  rows?: number;
  placeholder?: string;
};

export type RecordSectionConfig = {
  table: string;
  title: string;
  description: string;
  fields: RecordField[];
  approve?: boolean;
};

type Row = Record<string, unknown>;

function fieldDefault(row: Row | undefined, field: RecordField): string {
  if (!row) return "";
  const value = row[field.name];
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join("\n");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

function FieldInput({ field, row }: { field: RecordField; row?: Row }) {
  const kind = field.kind ?? "text";
  if (kind === "checkbox") {
    return (
      <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
        <input type="hidden" name={`kind_${field.name}`} value="checkbox" />
        <input type="checkbox" name={`f_${field.name}`} defaultChecked={Boolean(row?.[field.name])} /> {field.label}
      </label>
    );
  }
  return (
    <label className="block">
      <span className={labelClass}>{field.label}</span>
      <input type="hidden" name={`kind_${field.name}`} value={kind} />
      {kind === "textarea" || kind === "json" ? (
        <textarea
          className={`${inputClass} ${kind === "json" ? "font-mono" : ""}`}
          name={`f_${field.name}`}
          rows={field.rows ?? (kind === "json" ? 5 : 3)}
          defaultValue={fieldDefault(row, field)}
          required={field.required}
          placeholder={field.placeholder}
        />
      ) : kind === "select" ? (
        <select className={inputClass} name={`f_${field.name}`} defaultValue={fieldDefault(row, field)} required={field.required}>
          <option value="">Not set</option>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : (
        <input
          className={inputClass}
          name={`f_${field.name}`}
          type={kind === "number" ? "number" : kind === "date" ? "date" : "text"}
          defaultValue={fieldDefault(row, field)}
          required={field.required}
          placeholder={field.placeholder}
        />
      )}
    </label>
  );
}

function RecordForm({
  table,
  returnPath,
  row,
  fields,
  statusOptions,
  submitLabel,
}: {
  table: string;
  returnPath: string;
  row?: Row;
  fields: RecordField[];
  statusOptions: readonly string[];
  submitLabel: string;
}) {
  return (
    <form action={saveBranchRecord} className="space-y-4">
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="return_path" value={returnPath} />
      {row?.id ? <input type="hidden" name="id" value={String(row.id)} /> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {fields.map((field) => <FieldInput key={field.name} field={field} row={row} />)}
        <label className="block">
          <span className={labelClass}>Status</span>
          <select className={inputClass} name="status" defaultValue={row?.status ? String(row.status) : "draft"}>
            {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </div>
      <button className={buttonClass} type="submit">{submitLabel}</button>
    </form>
  );
}

export function RecordSection({
  config,
  rows,
  returnPath,
  statusOptions,
  canDelete,
}: {
  config: RecordSectionConfig;
  rows: Row[];
  returnPath: string;
  statusOptions: readonly string[];
  canDelete: boolean;
}) {
  return (
    <section className="space-y-4 rounded-lg border border-line bg-white p-5">
      <div>
        <h2 className="text-lg font-semibold text-ink">{config.title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{config.description}</p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-md border border-line bg-muted p-4 text-sm text-ink-muted">
          No records yet. Create one only when the underlying facts are confirmed.
        </p>
      ) : null}

      {rows.map((row) => (
        <details key={String(row.id)} className="rounded-md border border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink">
            {String(row.name ?? row.title ?? row.key ?? row.slug ?? row.id)}
            <span className="ml-2 font-normal"><StatusBadge status={String(row.status ?? "draft")} /></span>
          </summary>
          <div className="mt-4 space-y-3">
            <RecordForm
              table={config.table}
              returnPath={returnPath}
              row={row}
              fields={config.fields}
              statusOptions={statusOptions}
              submitLabel="Save record"
            />
            <div className="flex flex-wrap gap-3 border-t border-line pt-3">
              {config.approve && row.state !== "approved" ? (
                <form action={approveTechnologyTransfer}>
                  <input type="hidden" name="id" value={String(row.id)} />
                  <input type="hidden" name="return_path" value={returnPath} />
                  <button className={secondaryButtonClass} type="submit">Approve transfer</button>
                </form>
              ) : null}
              {canDelete ? (
                <form action={deleteBranchRecord}>
                  <input type="hidden" name="table" value={config.table} />
                  <input type="hidden" name="id" value={String(row.id)} />
                  <input type="hidden" name="return_path" value={returnPath} />
                  <button className={secondaryButtonClass} type="submit">Delete</button>
                </form>
              ) : null}
            </div>
          </div>
        </details>
      ))}

      <details className="rounded-md border border-dashed border-line p-4">
        <summary className="cursor-pointer text-sm font-semibold text-brand-deep">Add record</summary>
        <div className="mt-4">
          <RecordForm
            table={config.table}
            returnPath={returnPath}
            fields={config.fields}
            statusOptions={statusOptions}
            submitLabel="Create record"
          />
        </div>
      </details>
    </section>
  );
}
