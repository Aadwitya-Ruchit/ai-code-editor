export const RECENT_PLAYGROUNDS_LIMIT = 5;

export type PlaygroundSortOption =
  | "updated-desc"
  | "updated-asc"
  | "created-desc"
  | "title-asc"
  | "title-desc";

export interface FilterablePlayground {
  id: string;
  title: string;
  description: string | null;
  template: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  Starmark?: { isMarked: boolean }[];
}

export interface PlaygroundFilterOptions {
  filter?: "all" | "starred";
  search?: string;
  template?: string;
  sort?: PlaygroundSortOption;
}

/**
 * Returns at most `limit` playgrounds for the sidebar Recent list.
 */
export function getRecentPlaygrounds<T>(
  playgrounds: T[],
  limit: number = RECENT_PLAYGROUNDS_LIMIT
): T[] {
  return playgrounds.slice(0, Math.max(0, limit));
}

/**
 * Filters and sorts playgrounds without mutating the input array.
 */
export function filterAndSortPlaygrounds<T extends FilterablePlayground>(
  projects: T[],
  options: PlaygroundFilterOptions = {}
): T[] {
  const {
    filter = "all",
    search = "",
    template = "ALL",
    sort = "updated-desc",
  } = options;

  const query = search.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (filter === "starred" && !project.Starmark?.[0]?.isMarked) {
      return false;
    }

    if (template !== "ALL" && project.template !== template) {
      return false;
    }

    if (query) {
      const titleMatch = project.title.toLowerCase().includes(query);
      const descMatch = (project.description || "").toLowerCase().includes(query);
      const templateMatch = project.template.toLowerCase().includes(query);
      if (!titleMatch && !descMatch && !templateMatch) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case "updated-asc":
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      case "created-desc":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "title-asc":
        return a.title.localeCompare(b.title);
      case "title-desc":
        return b.title.localeCompare(a.title);
      case "updated-desc":
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });
}
