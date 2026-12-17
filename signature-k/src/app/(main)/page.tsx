import { MonographHero } from "@/components/editorial/MonographHero";
import { CurvedPortraitRibbon } from "@/components/editorial/CurvedPortraitRibbon";
import { AtelierStorySplit } from "@/components/editorial/AtelierStorySplit";
import { DialMetricsArc } from "@/components/editorial/DialMetricsArc";
import { AtelierBentoGrid } from "@/components/editorial/AtelierBentoGrid";
import { SelectedCommissionsMasonry } from "@/components/editorial/SelectedCommissionsMasonry";
import { EditionCarousel } from "@/components/editorial/EditionCarousel";
import { CommissionTierMatrix } from "@/components/editorial/CommissionTierMatrix";
import { FlipbookProofBand } from "@/components/editorial/FlipbookProofBand";
import { ClientReviewStrip } from "@/components/editorial/ClientReviewStrip";
import { AtelierFaqSplit } from "@/components/editorial/AtelierFaqSplit";

export default function Home() {
  return (
    <>
      <MonographHero />
      <CurvedPortraitRibbon id="archive" />
      <AtelierStorySplit id="atelier" />
      <DialMetricsArc id="process" />
      <AtelierBentoGrid id="studio-os" />
      <SelectedCommissionsMasonry id="portfolio" />
      <EditionCarousel id="editions" />
      <CommissionTierMatrix id="packages" />
      <FlipbookProofBand id="proofing-experience" />
      <ClientReviewStrip id="reviews" />
      <AtelierFaqSplit id="faq" />
    </>
  );
}
