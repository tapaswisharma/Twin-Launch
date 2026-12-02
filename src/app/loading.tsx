export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true" aria-label="Loading">
      <div className="flex items-end gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="w-1.5 animate-pulse-soft rounded-full bg-lime" style={{ height: `${16 + ((i * 7) % 20)}px`, animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}
