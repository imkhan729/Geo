import { useState } from "react";
import { trackEvent } from "@/lib/analytics";

/**
 * FreeGeoTagger Pro waitlist.
 *
 * There is no form backend on this static site, so joining composes a
 * prefilled email in the visitor's own mail app addressed to the site contact.
 * Nothing is stored by this page and no fake "you're in" state is shown: the
 * signup only exists once the visitor actually sends that email.
 */
export function ProWaitlist({ sourcePage }: { sourcePage: string }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("agency");
  const [clients, setClients] = useState("2-5");
  const [feature, setFeature] = useState("saved-locations");
  const [opened, setOpened] = useState(false);

  const subject = encodeURIComponent("FreeGeoTagger Pro waitlist");
  const body = encodeURIComponent(
    [
      "Please add me to the FreeGeoTagger Pro waitlist.",
      "",
      `Email: ${email || "(your email)"}`,
      `I am a: ${role}`,
      `Clients per month: ${clients}`,
      `Most wanted feature: ${feature}`,
    ].join("\n"),
  );
  const mailto = `mailto:contact@freegeotagger.com?subject=${subject}&body=${body}`;

  return (
    <section aria-labelledby="pro-waitlist" className="not-prose mt-10 rounded-2xl border border-primary/25 bg-primary/5 p-6">
      <h2 id="pro-waitlist" className="font-display text-xl font-bold mb-2">
        FreeGeoTagger Pro for agencies: coming soon
      </h2>
      <p className="text-sm text-muted-foreground mb-3">
        The free tool stays free. Pro is for people who geotag photos for many clients. It adds
        saved locations per client, CSV import, and title, description and keyword templates
        written into your files. Pro still runs in your browser, and your photos are never uploaded.
      </p>
      <p className="text-sm text-muted-foreground mb-3">
        We won't promise rankings. Pro is about doing the same work faster and more consistently.
      </p>
      <p className="text-sm font-medium mb-4">
        Planned price: under $5 a month. Waitlist members get first access and launch pricing.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@agency.com"
            className="min-h-[44px] w-full rounded-lg border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">I am a…</span>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-border bg-background px-3 py-2">
            <option value="agency">Agency</option>
            <option value="freelancer-va">Freelancer or VA</option>
            <option value="business-owner">Business owner</option>
            <option value="photographer">Photographer</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Clients per month</span>
          <select value={clients} onChange={(e) => setClients(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-border bg-background px-3 py-2">
            <option value="1">1</option>
            <option value="2-5">2–5</option>
            <option value="6-20">6–20</option>
            <option value="20+">20+</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Most wanted feature</span>
          <select value={feature} onChange={(e) => setFeature(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-border bg-background px-3 py-2">
            <option value="saved-locations">Saved locations per client</option>
            <option value="csv-import">CSV import</option>
            <option value="metadata-templates">Title/description/keyword templates</option>
            <option value="gps-stamp">GPS stamp overlay</option>
            <option value="gpx-sync">GPX track sync</option>
            <option value="bulk-remove">Bulk GPS removal</option>
          </select>
        </label>
      </div>
      <a
        href={mailto}
        onClick={() => {
          setOpened(true);
          trackEvent("waitlist_signup", { source_page: sourcePage, role });
        }}
        className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-primary px-6 py-2.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Join the waitlist
      </a>
      <p className="mt-3 text-xs text-muted-foreground">
        Joining opens your email app with a prefilled message to us — press send there to complete
        your signup. One email when Pro launches. No spam. Ask us anytime to delete your email.
      </p>
      {opened && (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          Your email app should have opened with the waitlist message ready to send.
        </p>
      )}
    </section>
  );
}
