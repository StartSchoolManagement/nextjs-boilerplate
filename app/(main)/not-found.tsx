import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        That tweet or profile does not exist.
      </p>
      <Link href="/" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
        Back to home
      </Link>
    </div>
  )
}
