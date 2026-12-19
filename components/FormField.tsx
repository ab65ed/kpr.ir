/**
 * One labelled form field: clean title (with emerald `*` when required),
 * conditional error line, and the form control itself.
 */
export function FormField({
  title,
  required = false,
  error,
  children,
}: {
  title: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 items-stretch text-base">
      <div className="flex flex-col gap-1">
        <label className="text-sm font-bold text-black-500 flex items-center gap-1">
          <span>{title}</span>
          {required ? <span className="text-primary-200 font-extrabold">*</span> : null}
        </label>
        {error ? <p className="text-xs font-medium text-black-200 whitespace-pre-line">{error}</p> : null}
      </div>
      {children}
    </div>
  );
}
