import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { formatEnum } from '@/lib/format';

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Classes for the wrapper, e.g. to span grid columns. */
  fieldClassName?: string;
}

/** Label, control, then either the error or the hint, wired together for screen readers. */
function Field({ id, label, error, hint, required, fieldClassName, children }: FieldProps & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', fieldClassName)}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">
        {label}
        {required && (
          <span className="text-destructive-text" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="mt-1.5 text-[13px] font-medium text-destructive-text">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="mt-1.5 text-[13px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function controlProps(id: string, error?: string, hint?: ReactNode) {
  return { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-note` : undefined };
}

export const TextField = forwardRef<HTMLInputElement, FieldProps & InputHTMLAttributes<HTMLInputElement>>(function TextField(
  { label, error, hint, fieldClassName, className, ...props },
  ref
) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, fieldClassName }} required={props.required}>
      <input ref={ref} {...controlProps(id, error, hint)} className={cn('control', className)} {...props} />
    </Field>
  );
});

export const SelectField = forwardRef<HTMLSelectElement, FieldProps & SelectHTMLAttributes<HTMLSelectElement>>(function SelectField(
  { label, error, hint, fieldClassName, className, children, ...props },
  ref
) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, fieldClassName }} required={props.required}>
      <select ref={ref} {...controlProps(id, error, hint)} className={cn('control', className)} {...props}>
        {children}
      </select>
    </Field>
  );
});

export const TextareaField = forwardRef<HTMLTextAreaElement, FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextareaField(
  { label, error, hint, fieldClassName, className, rows = 3, ...props },
  ref
) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, fieldClassName }} required={props.required}>
      <textarea ref={ref} rows={rows} {...controlProps(id, error, hint)} className={cn('control h-auto py-2 leading-6', className)} {...props} />
    </Field>
  );
});

/** <option>s for a list of enum values: FULL_TIME reads "Full time". */
export function EnumOptions({ values }: { values: readonly string[] }) {
  return values.map((value) => (
    <option key={value} value={value}>
      {formatEnum(value)}
    </option>
  ));
}
