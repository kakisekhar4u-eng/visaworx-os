import Link from "next/link";
import { Container } from "./Container";
import { Logo } from "./Logo";
import { routes } from "../config/routes";
import { site } from "../config/site";

export function Footer() {
  return (
    <footer className="bg-[#071f4a] text-white">
      <Container>
        <div className="grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="inline-flex rounded-2xl bg-white p-3">
              <Logo className="h-auto w-44" />
            </div>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/70">
              Visa intelligence, readiness and expert human consultation for more confident visa decisions.
            </p>
          </div>

          <div>
            <h2 className="font-bold">Explore</h2>
            <div className="mt-4 flex flex-col gap-1 text-sm text-white/70">
              <Link className="inline-flex min-h-12 items-center" href={routes.services}>
                Services
              </Link>
              <Link className="inline-flex min-h-12 items-center" href={routes.countries}>
                Countries
              </Link>
              <Link className="inline-flex min-h-12 items-center" href={routes.readiness}>
                Visa Readiness
              </Link>
              <Link className="inline-flex min-h-12 items-center" href={routes.faq}>
                FAQs
              </Link>
            </div>
          </div>

          <div>
            <h2 className="font-bold">Klar Travels</h2>
            <a
              href={site.klarTravelsUrl}
              className="mt-4 inline-flex rounded-2xl bg-white p-3"
              aria-label="Visit Klar Travels"
            >
              <Logo kind="klar" className="h-auto w-28" />
            </a>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/70">
              <a className="inline-flex min-h-12 items-center" href={site.klarTravelsUrl}>
                Visit Klar Travels
              </a>
              <a className="inline-flex min-h-12 items-center" href={`mailto:${site.supportEmail}`}>
                {site.supportEmail}
              </a>
            </div>
          </div>

          <div>
            <h2 className="font-bold">Important</h2>
            <p className="mt-4 text-sm leading-6 text-white/70">
              Visa decisions are made solely by the relevant authority. Visaworx does not guarantee approval.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 py-6 text-sm text-white/60">
          © {new Date().getFullYear()} Visaworx. A Klar Travels business vertical.
        </div>
      </Container>
    </footer>
  );
}
