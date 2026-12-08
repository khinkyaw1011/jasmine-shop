// The home hero and promo banner (plan 05). Slides are HomePromos rows from Wix CMS, joined by the
// page to their Wix Stores product (photo, name). No auto-advance; the arrows and dots move it, and
// every slide's links are real links. A click on a slide sends `promotion_clicked` to PostHog.
import { useState } from "react";
import { imgAttrs } from "../../wix/media";
import { track } from "../../lib/analytics";

export interface PromoSlide {
  id: string; // the HomePromos row's _id
  eyebrow: string;
  title: string;
  text: string;
  buttonLabel: string;
  href: string;
  imageUrl: string;
  productSlug: string;
}

function Arrow({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "prev" ? <path d="M19 12H5m6-6l-6 6 6 6" /> : <path d="M5 12h14m-6-6l6 6-6 6" />}
    </svg>
  );
}

export default function HomeCarousel({ slides, placement }: { slides: PromoSlide[]; placement: "hero" | "banner" }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const go = (n: number) => setIndex(((n % count) + count) % count);
  const hero = placement === "hero";

  if (count === 0) return null;

  const clicked = (s: PromoSlide, i: number) =>
    track(
      "promotion_clicked",
      { promotion_id: s.id, promotion_title: s.title, placement, position: i + 1, destination: s.href, product_slug: s.productSlug || undefined },
      true,
    );

  return (
    <section
      aria-roledescription="carousel"
      aria-label={hero ? "Featured releases" : "Promotions"}
      className={`relative overflow-hidden rounded-sm ${hero ? "bg-surface" : "bg-promo"}`}
    >
      {slides.map((s, i) => {
        const img = imgAttrs(s.imageUrl, "(min-width: 768px) 55vw, 100vw");
        const active = i === index;
        const Heading = hero && i === 0 ? "h1" : "h2";
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={!active}
            className={active ? "grid md:grid-cols-[1fr_1.1fr]" : "hidden"}
          >
            <div className={`order-2 flex flex-col justify-center px-6 pb-16 pt-6 md:order-1 md:py-16 ${hero ? "md:pl-14 lg:pl-20" : "md:pl-14 lg:pl-16"}`}>
              {s.eyebrow && <p className="font-display text-lg font-semibold uppercase tracking-wide md:text-xl">{s.eyebrow}</p>}
              <Heading className="mt-1 font-display text-[2.75rem] font-bold uppercase leading-[0.95] md:text-[4rem] lg:text-[5rem]">{s.title}</Heading>
              {s.text && <p className="mt-4 text-lg text-foreground/80 md:text-xl">{s.text}</p>}
              <a href={s.href} onClick={() => clicked(s, i)} tabIndex={active ? 0 : -1} className="btn-primary mt-7 w-fit min-w-36 px-9">
                {s.buttonLabel || "Shop now"}
              </a>
            </div>
            <a
              href={s.href}
              onClick={() => clicked(s, i)}
              tabIndex={-1}
              aria-hidden="true"
              className="relative order-1 block aspect-[4/3] md:order-2 md:aspect-auto md:min-h-[480px] lg:min-h-[560px]"
            >
              {"src" in img ? (
                <img {...img} loading={hero && i === 0 ? "eager" : "lazy"} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0 bg-tile-1" />
              )}
            </a>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <div className={`absolute bottom-6 flex gap-2.5 ${hero ? "left-6 md:left-14 lg:left-20" : "right-6 md:right-10"}`}>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  hero ? (i === index ? "bg-foreground" : "bg-foreground/20") : i === index ? "bg-foreground" : "bg-card"
                }`}
              />
            ))}
          </div>
          {hero && (
            <div className="absolute bottom-4 right-4 flex gap-3 md:right-6">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="flex h-11 w-11 items-center justify-center rounded-full bg-card shadow-sm hover:bg-secondary">
                <Arrow dir="prev" />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="flex h-11 w-11 items-center justify-center rounded-full bg-card shadow-sm hover:bg-secondary">
                <Arrow dir="next" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
