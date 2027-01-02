"use client";
export function PrintButton() {
  return (
    <button
      type="button"
      className="bg-ink text-paper px-5 py-3 print:hidden"
      onClick={() => window.print()}
    >
      Print or save PDF
    </button>
  );
}
