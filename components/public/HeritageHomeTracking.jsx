"use client";
import {useEffect} from "react";
import {createClient} from "@/lib/supabase/client";
import {recordPublicConversion} from "@/lib/public-attribution";
export default function HeritageHomeTracking(){useEffect(()=>{const client=createClient();recordPublicConversion(client,"home_view",{once:true,placement:"home"}).catch(()=>{})},[]);return null}
