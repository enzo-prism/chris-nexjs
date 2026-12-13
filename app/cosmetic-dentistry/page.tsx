import RouteShell from "../[...slug]/page-shell";
import { generateMetadata as generateCatchallMetadata } from "../[...slug]/page";
import CosmeticDentistry from "@/pages/CosmeticDentistry";

export const generateMetadata = async () =>
  generateCatchallMetadata({
    params: { slug: ["cosmetic-dentistry"] },
  });

export default function CosmeticDentistryPage() {
  return (
    <RouteShell ssrPath="/cosmetic-dentistry">
      <CosmeticDentistry />
    </RouteShell>
  );
}
