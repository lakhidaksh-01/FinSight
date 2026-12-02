import { Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

/*
 * Breadcrumbs
 * -----------
 * Displays the user's current location inside FinSight.
 */
function Breadcrumbs({ items = [] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex items-center overflow-x-auto"
    >
      <ol className="flex items-center gap-1.5 whitespace-nowrap">
        <li className="flex items-center">
          <Link
            to="/app/dashboard"
            aria-label="Dashboard"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
          >
            <Home size={14} strokeWidth={1.9} />
          </Link>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="flex items-center gap-1.5"
            >
              <ChevronRight
                size={13}
                strokeWidth={1.8}
                className="shrink-0 text-[var(--text-muted)]/70"
              />
              {item.path && !isLast ? (
                <Link
                  to={item.path}
                  className="rounded-lg px-2 py-0.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={`px-1.5 py-0.5 text-xs font-semibold ${
                    isLast
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
