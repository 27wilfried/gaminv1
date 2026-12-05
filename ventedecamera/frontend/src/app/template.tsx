/**
 * Page transition: template.tsx remounts on every navigation, so each page
 * enters with a soft fade instead of popping in. Content stays server-rendered
 * and SEO-visible; `prefers-reduced-motion` neutralises the animation (globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-in">{children}</div>;
}
