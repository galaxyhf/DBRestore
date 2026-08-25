import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/utils";
export function ElapsedTime({ startedAt, active }: { startedAt?: number; active: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => { if (!active) return; const timer = window.setInterval(() => tick((value) => value + 1), 1000); return () => window.clearInterval(timer); }, [active]);
  return <>{startedAt ? formatDuration(Math.floor((Date.now() - startedAt) / 1000)) : "00:00:00"}</>;
}
