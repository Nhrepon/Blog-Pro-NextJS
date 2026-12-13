export interface NavItem {
  href: string;
  label: string;
  roles: string[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Content",
    items: [
      { href: "/dashboard", label: "Overview", roles: ["admin", "editor", "author"] },
      { href: "/dashboard/posts", label: "Posts & reviews", roles: ["admin", "editor", "author"] },
      { href: "/dashboard/categories", label: "Categories", roles: ["admin", "editor"] },
      { href: "/dashboard/tags", label: "Tags", roles: ["admin", "editor"] },
      { href: "/dashboard/media", label: "Media", roles: ["admin", "editor", "author"] },
    ],
  },
  {
    title: "Growth",
    items: [
      { href: "/dashboard/seo", label: "SEO, GEO & AIEO", roles: ["admin", "editor"] },
      { href: "/dashboard/indexing", label: "Instant indexing", roles: ["admin", "editor"] },
      { href: "/dashboard/schema", label: "Schema & AI agents", roles: ["admin", "editor"] },
    ],
  },
  {
    title: "Engagement",
    items: [
      { href: "/dashboard/comments", label: "Comments", roles: ["admin", "editor"] },
      { href: "/dashboard/messages", label: "Messages", roles: ["admin", "editor"] },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/dashboard/users", label: "Users & roles", roles: ["admin"] },
      { href: "/dashboard/settings", label: "Settings", roles: ["admin"] },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/dashboard/profile", label: "My profile", roles: ["admin", "editor", "author", "subscriber"] },
    ],
  },
];

export const SECTIONS_FOR_ROLE = (role: string): NavSection[] =>
  NAV_SECTIONS.map((s) => ({
    title: s.title,
    items: s.items.filter((i) => i.roles.includes(role)),
  })).filter((s) => s.items.length > 0);
