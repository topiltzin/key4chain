import { states as text } from "./messages";

export default function Loading() {
  return (
    <div role="status" className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <span className="sr-only">{text.loading}</span>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="aspect-square animate-pulse rounded-card bg-line" />
      ))}
    </div>
  );
}
