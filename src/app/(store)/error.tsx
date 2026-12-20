"use client";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { states as text } from "./messages";

export default function StoreError({ retry }: { error: Error; retry: () => void }) {
  return (
    <EmptyState title={text.errorTitle} message={text.errorMessage}>
      <Button onClick={() => retry()}>{text.retry}</Button>
    </EmptyState>
  );
}
