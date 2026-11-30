import StaggerCards from "@/components/motion/StaggerCards";
import CardPhoto from "@/components/ui/CardPhoto";
import Icon from "@/components/ui/Icon";
import SeeAll from "@/components/ui/SeeAll";
import { metaDescription } from "@/lib/pages";
import type { Faith, PhotoData, Project, ProjectStatus } from "@/lib/contentTypes";

export interface ProjectItem extends Pick<Project, "id" | "status" | "type" | "agency" | "timeline" | "summary" | "verified" | "lastVerified" | "cost" | "progress"> {
  sources: { title: string; url: string }[];
  primaryName: string;
  secondaryName: string;
  lastVerifiedLabel: string;
  href: string;
  faith: Faith;
  photo: PhotoData | null;
}
export interface ProjectLabels {
  groups: Record<ProjectStatus, string>;
  types: Record<string, string>;
  agency: string;
  timeline: string;
  sources: string;
  lastVerified: string;
  unverified: string;
  readMore: string;
  cost: string;
  /** "{n}% built" template */
  progress: string;
}

/** Thin saffron progress bar: how far the work has come (sourced inspections; 100 when completed). */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="progress mt-3" role="img" aria-label={label} title={label}>
      <span className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Status badge per DESIGN.md: Completed = gold, Under construction = saffron pulse, Announced = ash outline. */
export function StatusBadge({ status, label }: { status: ProjectStatus; label: string }) {
  const cls =
    status === "completed"
      ? "bg-kashi-diya text-kashi-night"
      : status === "under_construction"
        ? "border border-kashi-saffron text-kashi-marigold"
        : "border border-kashi-ash/40 text-kashi-ash/80";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.7rem] font-medium tracking-wide ${cls}`}>
      {status === "under_construction" && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-kashi-saffron" />}
      {label}
    </span>
  );
}

/**
 * Server component, rendered inside <Static> (no hydration). `carousel`: the
 * home page, where each card is photo, status, name, a two-line summary and
 * a link (agency, timeline and sources live on the projects page and each
 * project's page), shown as one snap carousel per status on phones and
 * tablets with a "See all" link.
 */
export default function ProjectsList({ groups, labels, carousel, compact = false }: { groups: { status: ProjectStatus; items: ProjectItem[] }[]; labels: ProjectLabels; carousel?: { href: string; label: string }; /** Listing page: the short card (photo, chips, name, progress, two lines) in a grid; details live on the project pages */ compact?: boolean }) {
  // Home: status H3s and card H4s under the section H2; projects page: one level up, under its H1.
  const [GroupH, CardH] = carousel ? (["h3", "h4"] as const) : (["h2", "h3"] as const);
  const short = !!carousel || compact;
  return (
    <>
      {groups.map((g) => (
        <div key={g.status} className="container-kashi mt-14 max-lg:mt-10">
          <GroupH className="mb-6 max-lg:mb-2 flex items-center gap-4 text-h3 text-kashi-white">
            <span>{labels.groups[g.status]}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-kashi-diya/40 to-transparent" />
          </GroupH>
          <StaggerCards className={carousel ? "carousel-sm grid gap-6 md:grid-cols-2 xl:grid-cols-3" : "grid gap-6 md:grid-cols-2 xl:grid-cols-3"}>
            {g.items.map((p) => (
              <article key={p.id} id={carousel ? undefined : p.id} className="group grain relative flex flex-col rounded-kashi border border-kashi-rudraksha/60 bg-kashi-indigo/40 p-6 card-lift">
                <CardPhoto photo={p.photo} faith={p.faith} className="card-photo -mx-3 -mt-3 mb-5" carousel={!!carousel} />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} label={labels.groups[p.status]} />
                  <span className="rounded-full bg-kashi-rudraksha/50 px-2 py-0.5 text-[0.7rem] text-kashi-ash/80">{labels.types[p.type]}</span>
                  {p.cost && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-kashi-diya/30 px-2 py-0.5 text-[0.7rem] text-kashi-diya" title={labels.cost}>
                      <Icon name="ticket" className="h-3.5 w-3.5" />
                      <span className="sr-only">{labels.cost}: </span>
                      {p.cost}
                    </span>
                  )}
                </div>
                <CardH className="mt-4 text-[1.3rem] leading-snug text-kashi-white"><a href={p.href} className="hover:text-kashi-marigold">{p.primaryName}</a></CardH>
                <p className="text-sm text-kashi-ash/70">{p.secondaryName}</p>
                {typeof p.progress === "number" && p.status !== "announced" && (
                  <ProgressBar value={p.progress} label={labels.progress.replace("{n}", String(p.progress))} />
                )}
                {short ? (
                  <>
                    <p className="mt-3 line-clamp-2 text-kashi-ash/90">{metaDescription(p.summary, 140)}</p>
                    <a href={p.href} className="mt-auto inline-flex items-center gap-2 pt-5 text-sm text-kashi-diya underline decoration-kashi-diya/40 underline-offset-4 hover:text-kashi-marigold">
                      {labels.readMore}
                      <span aria-hidden="true">→</span>
                    </a>
                  </>
                ) : (
                  <>
                <p className="mt-4 text-kashi-ash/90">{p.summary}</p>
                <dl className="mt-5 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-kashi-diya/80">{labels.agency}</dt>
                    <dd className="mt-0.5 text-kashi-ash/85">{p.agency}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-kashi-diya/80">{labels.timeline}</dt>
                    <dd className="mt-0.5 text-kashi-ash/85">{p.timeline}</dd>
                  </div>
                </dl>
                <footer className="mt-auto pt-5 text-xs text-kashi-ash/60">
                  {!p.verified && <p className="mb-2 flex items-center gap-1.5 text-kashi-marigold/90"><Icon name="info" className="h-4 w-4 shrink-0" />{labels.unverified}</p>}
                  <p>
                    {labels.sources}:{" "}
                    {p.sources.map((s, i) => (
                      <span key={s.url}>
                        {i > 0 && " · "}
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-kashi-diya/40 underline-offset-2 hover:text-kashi-diya">
                          {s.title}
                        </a>
                      </span>
                    ))}
                  </p>
                  <p className="mt-1">
                    {labels.lastVerified}: <time dateTime={p.lastVerified}>{p.lastVerifiedLabel}</time>
                  </p>
                  <a href={p.href} className="mt-3 inline-flex items-center gap-2 text-sm text-kashi-diya underline decoration-kashi-diya/40 underline-offset-4 hover:text-kashi-marigold">
                    {labels.readMore}
                    <span aria-hidden="true">→</span>
                  </a>
                </footer>
                  </>
                )}
              </article>
            ))}
          </StaggerCards>
        </div>
      ))}
      {carousel && <SeeAll href={carousel.href} label={carousel.label} />}
    </>
  );
}
