"use client";

import { useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import TradePipeline from "@/components/staff/TradePipeline";

export default function PipelineScreen({email, role}) {
  const supabase = useMemo(() => createClient(), []);
  return <TradePipeline supabase={supabase} email={email} role={role}/>;
}
