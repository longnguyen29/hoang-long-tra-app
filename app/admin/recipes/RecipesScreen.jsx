"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import RecipeLab from "@/components/staff/RecipeLab";
import RecipeRadar from "@/components/staff/RecipeRadar";

export default function RecipesScreen({ email, role, userId, modules, view }) {
  const { supabase, logout } = useStaffClient();
  return view === "lab" ? <RecipeLab supabase={supabase} email={email}/> : <RecipeRadar supabase={supabase} email={email}/>;
}
