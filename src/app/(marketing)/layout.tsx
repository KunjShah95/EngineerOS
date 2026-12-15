import { MotionProvider } from "@/components/marketing/motion-provider";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <MotionProvider>{children}</MotionProvider>;
}
