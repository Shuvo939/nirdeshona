import { NavProgress } from "@/components/layout/nav-progress";

/** The lesson player of every course: its own bar (in the page), no site header, footer or tab bar. */
export default function CoursePlayerLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <NavProgress />
      {children}
    </>
  );
}
