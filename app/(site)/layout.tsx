import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingButtons } from "@/components/layout/FloatingButtons";
import { getBusinessSettings } from "@/lib/content";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getBusinessSettings();
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
      <FloatingButtons phone={settings.phones[0]} whatsappIntl={settings.whatsappIntl} />
    </>
  );
}
