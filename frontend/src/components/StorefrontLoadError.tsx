'use client';

export function StorefrontLoadError({
  error,
  onRetry,
}: {
  error: string | null;
  onRetry: () => Promise<void>;
}) {
  return (
    <section role="alert" className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="text-2xl font-bold text-[#1a1713]">We couldn&apos;t load the storefront</h1>
      <p className="text-sm text-[#6f675c] break-words">
        {error || 'The storefront could not be loaded. Please try again.'}
      </p>
      <button
        type="button"
        onClick={() => void onRetry()}
        className="bg-[#1a1713] hover:bg-[#2d2821] text-white font-semibold px-6 py-2.5 rounded-full text-sm transition"
      >
        Try again
      </button>
    </section>
  );
}
