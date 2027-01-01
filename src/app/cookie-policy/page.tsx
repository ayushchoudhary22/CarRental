import type { Metadata } from "next";
import { ConsentPreferenceControls } from "@/components/ConsentPreferenceButton";

export const metadata: Metadata = {
  description: "Review essential cookies and choose whether to allow analytics.",
  title: "Cookie Policy",
};

export default function CookiePolicyPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="eyebrow">
          Cookies & Session Storage
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-ink">
          Cookie Policy
        </h1>
      </header>


      <section className="space-y-4 text-sm leading-relaxed text-muted">
        <p>
          YatraMarg Travels uses strictly necessary HTTP-only cookies to authenticate customers and
          administrators securely on the server without storing tokens in browser{" "}
          <code>localStorage</code>. Non-essential analytics scripts are not loaded unless you
          explicitly opt in.
        </p>

        <div className="border border-[#DFD8C8] bg-parchment">
          <table className="responsive-table w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#DFD8C8] bg-paper text-ink">
              <tr>
                <th className="p-3 font-semibold">Cookie Name</th>
                <th className="p-3 font-semibold">Category</th>
                <th className="p-3 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              <tr>
                <td data-label="Cookie name" className="p-3 font-mono text-xs text-ink">ym_session</td>
                <td data-label="Category" className="p-3">Strictly Essential</td>
                <td data-label="Purpose" className="p-3">
                  HttpOnly opaque session reference linking your browser to your server-side login
                  session (expires in 14 days or on Sign Out).
                </td>
              </tr>
              <tr>
                <td data-label="Cookie name" className="p-3 font-mono text-xs text-ink">ym_consent</td>
                <td data-label="Category" className="p-3">Strictly Essential</td>
                <td data-label="Purpose" className="p-3">
                  Stores your cookie preference choice so the consent notice is respected.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ConsentPreferenceControls />
      </section>
    </article>
  );
}
