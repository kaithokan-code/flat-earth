import { Link } from 'react-router-dom'
import { DiscLogo } from '../components/ui/DiscLogo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export function About() {
  useDocumentMeta({
    title: 'About',
    description: 'What is Flat Earth? An independent digital publication with a sense of humor.',
  })

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="fe-card p-8 md:p-12 text-center space-y-4">
        <div className="flex justify-center">
          <DiscLogo size={88} />
        </div>
        <span className="fe-badge fe-badge-cyan">FILE 000 — DECLASSIFIED</span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
          About Flat Earth
        </h1>
        <p className="text-muted text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
          An independent digital magazine and open publishing platform wrapped in
          suspiciously dramatic conspiracy aesthetics.
        </p>
      </div>

      <div className="fe-card p-6 md:p-10 space-y-5 text-ink/90 leading-relaxed">
        <h2 className="font-display text-2xl font-bold text-white">
          Let&apos;s clear one thing up immediately.
        </h2>
        <p>
          Despite the name, Flat Earth has <strong className="text-white">nothing to do</strong> with
          promoting flat-earth theories. The name, spinning disc, classified labels, and cryptic
          system messages are purely a playful visual theme inspired by internet mysteries and
          retro intelligence archives.
        </p>
        <p>
          You can publish articles about <strong className="text-white">literally anything</strong>:
          software engineering, design, film criticism, science, travel stories, personal essays,
          weird history, tutorials, or humor.
        </p>

        <h2 className="font-display text-2xl font-bold text-white pt-4 border-t border-line">
          House Rules
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-muted">
          <li>Write clearly and respect your readers.</li>
          <li>No spam, harassment, or malicious links.</li>
          <li>Credit sources and images when applicable.</li>
          <li>Reports are reviewed by human administrators — not a rogue satellite.</li>
        </ul>

        <div className="pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="font-mono text-xs text-ac uppercase tracking-[0.12em]">
            Owned &amp; created by kaitho.
          </p>
          <div className="flex gap-2">
            <Link to="/explore" className="fe-btn-ghost">Explore Archive</Link>
            <Link to="/editor" className="fe-btn">Start Writing</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
