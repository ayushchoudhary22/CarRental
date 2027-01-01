import type { Metadata } from "next";
import { ConsentPreferenceControls } from "@/components/ConsentPreferenceButton";

export const metadata: Metadata = {
  title: "Cookie Policy",
};

export default function CookiePolicyPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Cookies & Session Storage
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-[#0A1628]">
          Cookie Policy
        </h1>
      </header>

      <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-4 text-xs sm:text-sm text-[#78350F]">
        <strong>Legal Review Notice:</strong> Review this cookie disclosure with an Indian legal
        advisor prior to launch.
      </div>

      <section className="space-y-4 text-sm leading-relaxed text-[#435063]">
        <p>
          YatraMarg Travels uses strictly necessary HTTP-only cookies to authenticate customers and
          administrators securely on the server without storing tokens in browser{" "}
          <code>localStorage</code>. Non-essential analytics scripts are not loaded unless you
          explicitly opt in.
        </p>

        <div className="overflow-x-auto border border-[#DFD8C8] bg-white">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#0A1628]">
              <tr>
                <th className="p-3 font-semibold">Cookie Name</th>
                <th className="p-3 font-semibold">Category</th>
                <th className="p-3 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              <tr>
                <td className="p-3 font-mono text-xs text-[#0A1628]">ym_session</td>
                <td className="p-3">Strictly Essential</td>
                <td className="p-3">
                  HttpOnly opaque session reference linking your browser to your server-side login
                  session (expires in 14 days or on Sign Out).
                </td>
              </tr>
              <tr>
                <td className="p-3 font-mono text-xs text-[#0A1628]">ym_consent</td>
                <td className="p-3">Strictly Essential</td>
                <td className="p-3">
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
