import ScrollDirector from "@/components/ScrollDirector";
import { preload } from "react-dom";
import { NotesPanel, TrioSpin, TurnControls, VariantSelector } from "@/components/ui";
import { fragrances, OFFICIAL_SITE } from "@/data/fragrances";
import { asset } from "@/lib/asset";

/** Fallback image shown without WebGL: a render of the scene (3D study, or the official product photo from the object scene on). */
function Still({ name, alt }: { name: string; alt: string }) {
  return (
    <picture className="still">
      <source media="(max-width: 760px)" srcSet={asset(`/renders/${name}-m.webp`)} />
      <img src={asset(`/renders/${name}.webp`)} alt={alt} loading="lazy" decoding="async" width={1600} height={1000} />
    </picture>
  );
}

export default function Page() {
  // the film's poster is the first thing on screen
  preload(asset("/photos/cosmic-hero-poster.webp"), { as: "image", fetchPriority: "high" });
  return (
    <>
      <a className="skip" href="#collection">
        Skip to the fragrances
      </a>

      <header className="masthead">
        <a className="masthead__mark" href="#silhouette" aria-label="Back to the top">
          cosmic<span className="masthead__sub">concept study</span>
        </a>
        <a className="masthead__tag" href="#about">
          Unofficial concept
        </a>
      </header>

      {/* official campaign media behind the live scene (© Kylie Cosmetics): the full 2.0 film opens the page,
          then each fragrance has its own still or film in the collection and the notes */}
      <div className="backdrop">
        <div className="backdrop__photo">
          <video
            className="backdrop__film"
            src={asset("/video/cosmic-2-0-splash.mp4")}
            poster={asset("/photos/cosmic-hero-poster.webp")}
            muted
            loop
            playsInline
            preload="none"
            aria-label="Campaign film: Kylie Jenner holds the chrome Cosmic bottle to her face, then the bottle rises from a splash of water (© Kylie Cosmetics)"
          />
        </div>
        {/* after the film: Kylie holds Cosmic up to the light; a slow drift and a passing light keep it alive */}
        <div className="backdrop__video backdrop__portrait">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
          <img src={asset("/photos/cosmic-portrait.webp")} alt="" decoding="async" fetchPriority="low" />
          <span className="backdrop__sweep" aria-hidden />
        </div>
        {/* the stills load once the visitor nears the collection (data-src, set by ScrollDirector) */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
        <img className="backdrop__video backdrop__still backdrop__still--pink" data-src={asset("/photos/cosmic-pink-shadow.webp")} alt="" decoding="async" />
        <video
          className="backdrop__video"
          src={asset("/video/cosmic-2-0-splash.mp4")}
          poster={asset("/photos/cosmic-2-0-campaign.webp")}
          data-start="3.2"
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
        />
        {/* 2.0's second beat: the launch portrait, its bokeh drifting */}
        <div className="backdrop__video backdrop__banner">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
          <img data-src={asset("/photos/cosmic-2-0-banner.webp")} alt="" decoding="async" />
          <span className="bokeh bokeh--a" aria-hidden />
          <span className="bokeh bokeh--b" aria-hidden />
          <span className="bokeh bokeh--c" aria-hidden />
          <span className="bokeh bokeh--d" aria-hidden />
        </div>
        <video
          className="backdrop__video"
          src={asset("/video/cosmic-intense.mp4")}
          poster={asset("/photos/cosmic-intense-paint.webp")}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
        />
        {/* the notes: 2.0 among its ingredients, Intense sunk in red paint (official photographs) */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
        <img className="backdrop__video backdrop__still" data-src={asset("/photos/cosmic-2-0-scent.webp")} alt="" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
        <img className="backdrop__video backdrop__still" data-src={asset("/photos/cosmic-intense-paint.webp")} alt="" decoding="async" />
      </div>

      <main>
        {/* 01 — silhouette */}
        <section id="silhouette" data-scene className="scene scene--silhouette" aria-labelledby="t-hero">
          <div className="sticky">
            {/* the wordmark and its dusk veil leave together, before the portrait arrives */}
            <div className="hero" data-fade="-1,0,0.16,0.28">
              <h1 id="t-hero" className="wordmark">
                cosmic
                <span className="wordmark__sub">kylie jenner</span>
              </h1>
            </div>
            <p className="cue" data-fade="-1,0,0.04,0.16">
              Scroll to reveal
            </p>
            <div className="portrait-copy" data-fade="0.36,0.46,0.86,0.98">
              <p className="kicker">The first Cosmic · March 2024</p>
              <p className="statement">A bottle made to be held up to the light.</p>
            </div>
          </div>
        </section>

        {/* 02 — matter */}
        <section id="form" data-scene className="scene scene--form" aria-labelledby="t-form">
          <div className="sticky">
            <Still name="form" alt="The open Cosmic bottle, its rose-metal sprayer visible, filling with pink light while its orb cap floats above" />
            <div className="copy copy--left">
              <p className="kicker" data-fade="0,0.06,0.9,0.98">
                The making
              </p>
              <h2 id="t-form" className="display display--md" data-fade="0.02,0.1,0.3,0.38">
                Before glass, there is a gesture.
              </h2>
              <p className="statement" data-fade="0.3,0.38,0.56,0.64">
                The cap comes off. Light fills the glass, curve by curve.
              </p>
              <p className="statement" data-fade="0.62,0.7,1,1.1">
                The orb closes it again: a shape made to fit the palm of a hand.
              </p>
            </div>
            <aside className="footnote" aria-label="About this scene" data-fade="0.04,0.12,0.92,1">
              <p>
                <strong>An interpretation, not a reconstruction.</strong> Kylie Cosmetics describes the bottle as a
                sculpture &ldquo;from another world&rdquo;, made to fit the palm of a hand. How it comes together here is
                imagined, not the real manufacturing process.
              </p>
            </aside>
          </div>
        </section>

        {/* 03 — object */}
        <section id="object" data-scene className="scene scene--object" aria-labelledby="t-object">
          <div className="sticky">
            <Still name="object" alt="The Cosmic bottle in soft studio light (product photography © Kylie Cosmetics)" />
            <h2 id="t-object" className="sr-only">
              The sculptural object
            </h2>
            <div className="callout callout--cap" data-fade="0.02,0.08,0.3,0.38">
              <h3 className="callout__title">An orb for a cap</h3>
              <p>A sphere rests on a short neck, a small planet above the body.</p>
            </div>
            <div className="callout callout--hollow" data-fade="0.4,0.46,0.64,0.72">
              <h3 className="callout__title">Pressed, not cut</h3>
              <p>Soft hollows break the outline, the way a hand leaves its mark.</p>
            </div>
            <div className="callout callout--palm" data-fade="0.76,0.84,1.2,1.3">
              <h3 className="callout__title">Made for the palm</h3>
              <p>
                In the brand&rsquo;s words, it was &ldquo;formed to fit perfectly in the palm of your hand.&rdquo;
              </p>
            </div>
            <TurnControls />
            <p className="model-note" data-fade="0.02,0.1,0.95,1">
              Product photography © Kylie Cosmetics, given depth for this concept.
            </p>
          </div>
        </section>

        {/* 04 — collection */}
        <section id="collection" data-scene className="scene scene--collection" aria-labelledby="t-collection">
          <h2 id="t-collection" className="sr-only">
            The Cosmic collection
          </h2>
          {fragrances.map((f, i) => (
            <article key={f.id} id={f.id} data-step className="step" aria-labelledby={`t-${f.id}`}>
              <div className="sticky">
                <Still name={f.id} alt={`The ${f.name} bottle, surrounded by objects evoking its notes: ${f.bottle.summary} Product photography © Kylie Cosmetics.`} />
                {/* revealed line by line as the step scrolls, so every few steps of scroll bring something new */}
                <div className="variant" data-fade="-0.3,-0.06,0.55,0.66">
                  <p className="kicker" data-fade="-0.3,-0.06,0.55,0.66">
                    {f.position}
                  </p>
                  <h3 id={`t-${f.id}`} className="display display--variant" data-fade="-0.3,-0.06,0.55,0.66">
                    {f.name}
                  </h3>
                  <p className="variant__meta" data-fade="-0.2,0.02,0.55,0.66">
                    <span>{f.family}</span>
                    <span aria-hidden>·</span>
                    <span>{f.launch.label}</span>
                  </p>
                  <p className="variant__line" data-fade="0.04,0.12,0.55,0.66">{f.line}</p>
                  <ul className="variant__character" aria-label="Character" data-fade="0.14,0.22,0.55,0.66">
                    {f.character.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <p className="variant__bottle" data-fade="0.26,0.34,0.55,0.66">{f.bottle.summary}</p>
                  <a className="link" href={f.officialUrl} target="_blank" rel="noopener noreferrer" data-fade="0.3,0.38,0.55,0.66">
                    View on kyliecosmetics.com<span aria-hidden> ↗</span>
                    <span className="sr-only"> (official site, opens in a new tab)</span>
                  </a>
                </div>
                {i === 1 && <TrioSpin />}
              </div>
            </article>
          ))}
        </section>

        {/* 05 — notes */}
        <section id="notes" data-scene className="scene scene--notes" aria-labelledby="t-notes">
          <div className="sticky">
            <div className="copy copy--notes">
              <p className="kicker">The olfactory universe</p>
              <h2 id="t-notes" className="display display--md">
                How each one unfolds
              </h2>
              <NotesPanel />
              <p className="footnote footnote--inline">
                Notes and accords as Kylie Cosmetics lists them. An accord is a composed impression, not an ingredient.
                The light and colour here are an abstract reading, not a description of what is in the bottle.
              </p>
            </div>
          </div>
        </section>

        {/* 06 — closing */}
        <section id="closing" data-scene className="scene scene--closing" aria-labelledby="t-closing">
          <div className="sticky">
            <Still name="closing" alt="The three bottles side by side: chrome, clear glass and red (product photography © Kylie Cosmetics)" />
            <div className="closing">
              <h2 id="t-closing" className="display display--lg" data-fade="0.02,0.16,2,3">
                One form. Three atmospheres.
              </h2>
              <p className="statement" data-fade="0.08,0.22,2,3">
                Cosmic, Cosmic 2.0 and Cosmic Intense share one sculptural silhouette. Each changes the light around it.
              </p>
              <a className="cta" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" data-fade="0.12,0.26,2,3">
                Discover the collection at kyliecosmetics.com<span aria-hidden> ↗</span>
                <span className="sr-only"> (official site, opens in a new tab)</span>
              </a>
            </div>
          </div>
        </section>

        <section id="about" className="about" aria-labelledby="t-about">
          <h2 id="t-about" className="about__title">
            About this study
          </h2>
          <div className="about__cols">
            <p>
              This is a personal concept experience made for a design portfolio. It is not a Kylie Cosmetics website or
              store, and it does not sell anything. Product names, notes and dates come from kyliecosmetics.com and trade
              press, checked in December 2026.
            </p>
            <p>
              The bottles and ingredients on screen are official Kylie Cosmetics photographs, cut out and given depth for
              this study; the campaign photograph and films are also © Kylie Cosmetics. None of it is an official 3D
              model, and the way the bottle assembles is a visual metaphor.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>
          Unofficial concept experience — design &amp; development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie
          Cosmetics.
        </p>
        <p className="footer__legal">
          Fan-made design concept inspired by COSMIC by Kylie Jenner. Not the official website and not affiliated with,
          endorsed by or sponsored by Kylie Cosmetics. All trademarks belong to their owners. Campaign film and
          photography © Kylie Cosmetics.
        </p>
        <p className="footer__credits">
          Product photography and the COSMIC name © Kylie Cosmetics, shown for non-commercial portfolio purposes only.
        </p>
      </footer>

      <VariantSelector />
      <ScrollDirector />
    </>
  );
}
