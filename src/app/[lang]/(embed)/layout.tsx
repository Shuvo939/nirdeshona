/** Pages meant for iframes on other sites: no site header, footer or menus. */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex-1 p-2 sm:p-3">{children}</main>;
}
