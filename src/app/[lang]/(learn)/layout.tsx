/**
 * Inside a course (the lesson player, HSC ICT): no site header, footer or tab bar. Each course
 * player draws its own header and footer.
 */
export default function LearnLayout({ children }: LayoutProps<"/[lang]">) {
  return <>{children}</>;
}
