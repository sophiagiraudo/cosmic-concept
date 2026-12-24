import ScrollDirector from "@/components/ScrollDirector";
import { Chapter, NotesPanel, Swatch, TurnControls, VariantSelector } from "@/components/ui";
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
  return (
    <>
      <a className="skip" href="#collection">
        Skip to the fragrances
      </a>

      <header className="masthead">
        <a className="masthead__mark" href="#silhouette" aria-label="Back to the top">
          cosmic<span className="masthead__sub">concept study</span>
        </a>
        <Chapter />
        <a className="masthead__tag" href="#about">
          Unofficial concept
        </a>
      </header>

      {/* official campaign media behind the live scene: the portrait opens the page, the splash film belongs to 2.0 */}
      <div className="backdrop">
        <picture className="backdrop__photo">
          <img
            src={asset("/photos/kylie-cosmic.webp")}
            alt="Kylie Jenner holding a Cosmic bottle up to the light (campaign photography © Kylie Cosmetics)"
            fetchPriority="high"
            width={1900}
            height={1065}
          />
        </picture>
        <video
          className="backdrop__video"
          src={asset("/video/cosmic-2-0-splash.mp4")}
          poster={asset("/photos/cosmic-2-0-campaign.webp")}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      <main>
        {/* 01 — silhouette */}
        <section id="silhouette" data-scene className="scene scene--silhouette" aria-labelledby="t-hero">
          <div className="sticky">
            <div className="hero">
              <p className="kicker" data-fade="-1,0,0.5,0.75">
                An unofficial concept study of a fragrance bottle
              </p>
              <h1 id="t-hero" className="display display--hero" data-fade="-1,0,0.6,0.85">
                cosmic
              </h1>
              <p className="lede" data-fade="0.5,0.66,0.82,0.96">
                Before you see the object, you see its light.
              </p>
              <p className="hero__credit" data-fade="-1,0,0.6,0.85">
                Campaign photography © Kylie Cosmetics
              </p>
              <p className="hero__legal" data-fade="-1,0,0.6,0.85">
                Fan-made design concept inspired by COSMIC by Kylie Jenner. Not the official website and not
                affiliated with, endorsed by or sponsored by Kylie Cosmetics. All trademarks belong to their owners.
              </p>
            </div>
            <p className="cue" data-fade="-1,0,0.04,0.16">
              Scroll to reveal
            </p>
          </div>
        </section>

        {/* 02 — matter */}
        <section id="form" data-scene className="scene scene--form" aria-labelledby="t-form">
          <div className="sticky">
            <Still name="form" alt="A clay vase held between two soft, anonymous forms" />
            <div className="copy copy--left">
              <p className="kicker" data-fade="0,0.06,0.9,0.98">
                02 — Matter
              </p>
              <h2 id="t-form" className="display display--md" data-fade="0.02,0.1,0.3,0.38">
                Before glass, there is pressure.
              </h2>
              <p className="statement" data-fade="0.34,0.42,0.6,0.68">
                Two forms lean in. The material remembers where they met.
              </p>
              <p className="statement" data-fade="0.66,0.74,1,1.1">
                When they let go, what is left is a shape made to be held.
              </p>
            </div>
            <aside className="footnote" aria-label="About this scene" data-fade="0.04,0.12,0.92,1">
              <p>
                <strong>An interpretation, not a reconstruction.</strong> Kylie Cosmetics describes the bottle as a
                sculpture &ldquo;from another world&rdquo;, made to fit the palm of a hand. A widely shared clip shows Kylie
                and Kendall Jenner hugging a clay vessel at a ceramics studio. The potter has said that piece was a gift for
                Kris Jenner, and no brand source links it to the bottle. Here, the embrace is a metaphor.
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
              <p>Soft hollows break the outline, the way a hand leaves its mark in clay.</p>
            </div>
            <div className="callout callout--palm" data-fade="0.76,0.84,1.2,1.3">
              <h3 className="callout__title">Made for the palm</h3>
              <p>
                In the brand&rsquo;s words, it was &ldquo;formed to fit perfectly in the palm of your hand.&rdquo;
              </p>
            </div>
            <TurnControls />
            <p className="model-note" data-fade="0.02,0.1,0.95,1">
              Product photography © Kylie Cosmetics. The sculpting sequence before it is a 3D study made for this concept.
            </p>
          </div>
        </section>

        {/* 04 — collection */}
        <section id="collection" data-scene className="scene scene--collection" aria-labelledby="t-collection">
          <h2 id="t-collection" className="sr-only">
            The Cosmic collection
          </h2>
          {fragrances.map((f) => (
            <article key={f.id} id={f.id} data-step className="step" aria-labelledby={`t-${f.id}`}>
              <div className="sticky">
                <Still name={f.id} alt={`The ${f.name} bottle, surrounded by objects evoking its notes: ${f.bottle.summary} Product photography © Kylie Cosmetics.`} />
                <div className="variant" data-fade="-0.3,-0.06,0.55,0.66">
                  <p className="kicker">
                    {String(f.order).padStart(2, "0")} <span aria-hidden>—</span> {f.position}
                  </p>
                  <h3 id={`t-${f.id}`} className="display display--variant">
                    {f.name}
                  </h3>
                  <p className="variant__meta">
                    <span>{f.family}</span>
                    <span aria-hidden>·</span>
                    <span>{f.launch.label}</span>
                  </p>
                  <p className="variant__line">{f.line}</p>
                  <ul className="variant__character" aria-label="Character">
                    {f.character.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <p className="variant__bottle">{f.bottle.summary}</p>
                  <a className="link" href={f.officialUrl} target="_blank" rel="noopener noreferrer">
                    View on kyliecosmetics.com<span aria-hidden> ↗</span>
                    <span className="sr-only"> (official site, opens in a new tab)</span>
                  </a>
                </div>
                <p className="variant__index" aria-hidden data-fade="-0.3,-0.06,0.55,0.66">
                  <Swatch id={f.id} />
                  {String(f.order).padStart(2, "0")}
                </p>
              </div>
            </article>
          ))}
        </section>

        {/* 05 — notes */}
        <section id="notes" data-scene className="scene scene--notes" aria-labelledby="t-notes">
          <div className="sticky">
            <div className="copy copy--notes">
              <p className="kicker">05 — The olfactory universe</p>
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
              <h2 id="t-closing" className="display display--lg" data-fade="0.2,0.4,2,3">
                One form. Three atmospheres.
              </h2>
              <p className="statement" data-fade="0.3,0.5,2,3">
                Cosmic, Cosmic 2.0 and Cosmic Intense share one sculptural silhouette. Each changes the light around it.
              </p>
              <a className="cta" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" data-fade="0.35,0.55,2,3">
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
              The bottle on screen is an original 3D interpretation modelled for this study from public reference. It is
              not an official model, and sizes and details are approximate. The clay, the two forms and the light are
              visual metaphors.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>
          Unofficial concept experience — design &amp; development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie
          Cosmetics.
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
