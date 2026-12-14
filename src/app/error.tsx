"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center" role="alert">
      <h1 className="text-4xl">Something went wrong</h1>
      <p className="mt-4 text-taupe">Sorry about that. Please try again. If it keeps happening, contact support@niasea.com.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={() => reset()} className="btn">Try again</button>
        <a href="/" className="btn btn-outline">Go to homepage</a>
      </div>
    </div>
  );
}