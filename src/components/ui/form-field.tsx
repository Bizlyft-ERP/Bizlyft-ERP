import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface FormFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  className?: string;
  inputClassName?: string;
  step?: string;
}

export function FormField({
  label, value, onChange, type = 'text', placeholder, required, hint, className, inputClassName, step,
}: FormFieldProps) {
  return (
    <div className={className || 'space-y-1.5'}>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        step={step || (type === 'number' ? '0.01' : undefined)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={inputClassName}
      />
      {hint && <p className="text-[11px] text-muted-foreground leading-tight">{hint}</p>}
    </div>
  );
}
