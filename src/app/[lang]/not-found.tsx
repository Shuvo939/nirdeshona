import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl font-bold text-primary">৪০৪</p>
      <h1 className="mt-4 text-2xl font-bold">পাতাটি খুঁজে পাওয়া যায়নি · Page not found</h1>
      <Link href="/" className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
        হোমে ফিরুন · Home
      </Link>
    </div>
  );
}
