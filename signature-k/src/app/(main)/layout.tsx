import { AtelierNavbar } from "@/components/editorial/AtelierNavbar";
import { MainShell } from "@/components/editorial/MainShell";
import { MonographFooter } from "@/components/editorial/MonographFooter";
import SmoothScroll from "@/components/SmoothScroll";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <SmoothScroll>
        <AtelierNavbar />
        <MainShell>
          {children}
        </MainShell>
        <MonographFooter />
      </SmoothScroll>
    </>
  );
}
