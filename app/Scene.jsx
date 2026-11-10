"use client";
import dynamic from "next/dynamic";
const ChainScene = dynamic(() => import("@/components/ChainScene"), { ssr: false, loading: () => <div className="scene" /> });
export default function Scene() { return <ChainScene />; }
