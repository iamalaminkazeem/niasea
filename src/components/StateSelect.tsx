"use client";

/** Picking a state reloads the checkout so the delivery fee and total update. */
export default function StateSelect({ states, value }: { states: string[]; value?: string }) {
  return (
    <select
      name="state"
      form="state-form"
      defaultValue={value ?? ""}
      className="input"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="" disabled>Select your state</option>
      {states.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}