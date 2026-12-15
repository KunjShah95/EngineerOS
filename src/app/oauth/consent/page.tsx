import type { Metadata } from "next";

import { ConsentScreen } from "@/components/oauth/ConsentScreen";

export const metadata: Metadata = {
  title: "Connect an app",
  robots: { index: false, follow: false },
};

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string | string[] }>;
}) {
  const { authorization_id } = await searchParams;
  const id = Array.isArray(authorization_id) ? authorization_id[0] : authorization_id;
  return <ConsentScreen authorizationId={id ?? null} />;
}
