import { cn } from "@/lib/cn";
import { Discord, Instagram, LinkedIn, Mail } from "@/components/ui/icons";
import { SOCIALS } from "./nav-links";

const ICON = {
  instagram: Instagram,
  linkedin: LinkedIn,
  discord: Discord,
  mail: Mail,
};

export function Socials({ inverse, size = 44, className }: { inverse?: boolean; size?: 36 | 44; className?: string }) {
  return (
    <ul className={cn("flex gap-3", className)}>
      {SOCIALS.map((s) => {
        const Icon = ICON[s.key];
        return (
          <li key={s.key}>
            <a
              href={s.href}
              target={s.key === "mail" ? undefined : "_blank"}
              rel="noreferrer"
              aria-label={s.label}
              className={cn(
                "flex items-center justify-center rounded-full border transition-colors",
                size === 44 ? "size-11" : "size-9",
                inverse ? "border-white text-white hover:bg-white/10" : "border-ink text-ink hover:bg-tint",
              )}
            >
              <Icon size={20} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
