import { SiteHeader } from '@/components/site-header'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl">{children}</main>
    </>
  )
}
