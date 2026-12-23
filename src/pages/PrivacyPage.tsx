import { usePageTitle } from '../hooks/usePageTitle';

export default function PrivacyPage() {
  usePageTitle('Privacy — Overclocked');

  return (
    <article className="mx-auto w-full max-w-[720px] px-5 pb-12 pt-10 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Privacy</h1>
      <p className="mt-2 text-sm text-muted">
        Overclocked is a static site. There is no account system, application server, or central
        database, and no analytics, ads, cookies, or third-party runtime scripts.
      </p>

      <div className="mt-8 space-y-8 text-sm text-muted">
        <section aria-labelledby="privacy-tasks">
          <h2 id="privacy-tasks" className="text-[15px] font-semibold text-fg">
            Tasks and settings
          </h2>
          <p className="mt-2">
            Tasks, collections, theme preferences, ASCII settings, and imported ASCII art are
            stored only in this browser on this device (local storage and IndexedDB). They are not
            encrypted at rest and are not synced anywhere. Anyone with access to this browser
            profile can read them. Clearing site data, using private browsing, or losing the
            device removes them. Export a JSON backup from Settings to move or keep your tasks.
          </p>
        </section>

        <section aria-labelledby="privacy-tools">
          <h2 id="privacy-tools" className="text-[15px] font-semibold text-fg">
            File tools
          </h2>
          <p className="mt-2">
            Files you choose in Merge PDF, Split PDF, Images to PDF, and other local tools are
            read and processed in this tab. They are never uploaded, never saved to browser
            storage, and never added to a history. Results exist in memory until you download them
            or close the page. The only network requests while a tool runs are for this site’s own
            static assets.
          </p>
        </section>

        <section aria-labelledby="privacy-ai">
          <h2 id="privacy-ai" className="text-[15px] font-semibold text-fg">
            Optional AI task extraction
          </h2>
          <p className="mt-2">
            If you enter your own API key in Settings and use AI extraction, the text you paste is
            sent directly from your browser to the provider you selected (Google Gemini, OpenAI,
            or Anthropic). That provider’s privacy terms apply to the request. No other task data
            is sent. The key is kept in this tab’s session storage by default; if you choose device
            storage it is saved in local storage, readable by any script on this site, and
            obfuscated rather than encrypted. Clear the key at any time from Settings.
          </p>
        </section>

        <section aria-labelledby="privacy-hosting">
          <h2 id="privacy-hosting" className="text-[15px] font-semibold text-fg">
            Hosting logs
          </h2>
          <p className="mt-2">
            The static site is delivered by a CDN host (Cloudflare). Like any web host, it sees
            standard request metadata such as IP address, user agent, requested path, and timing
            in its logs. If a review build is protected by Cloudflare Access, Access also processes
            the email address used to sign in.
          </p>
        </section>

        <section aria-labelledby="privacy-changes">
          <h2 id="privacy-changes" className="text-[15px] font-semibold text-fg">
            Changes
          </h2>
          <p className="mt-2">
            If a future feature adds telemetry, accounts, sync, or a server-side converter, this
            page and the site’s security policy will be updated before that feature ships.
          </p>
        </section>
      </div>
    </article>
  );
}
