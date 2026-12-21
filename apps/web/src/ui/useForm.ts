import { useCallback, useState } from 'react';
import { InputError } from '../db/repo.ts';

/** Form values plus a setter per field. Values stay as text until the form is submitted. */
export function useFormValues<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const set = useCallback(
    (field: keyof T) => (value: string) => setValues((prev) => ({ ...prev, [field]: value })),
    [],
  );
  return { values, set };
}

/** Runs a submit action and turns any failure into messages for the form. */
export function useSubmit(action: () => Promise<void>) {
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const submit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setBusy(true);
    try {
      await action();
      setErrors([]);
    } catch (error) {
      setErrors(error instanceof InputError ? error.errors : [String((error as Error).message)]);
    } finally {
      setBusy(false);
    }
  };
  return { errors, busy, submit, setErrors };
}
