"use client";

import { useEffect, useState } from "react";
import { client } from "@/lib/chain";

const n = (v) => (v == null ? "—" : Number(v).toLocaleString());

export default function LiveStats() {
  const [s, setS] = useState(null);
  const [online, setOnline] = useState(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const [info, vals] = await Promise.all([client.chainInfo(), client.rpc("validator_set")]);
        if (!live) return;
        setS({
          chain: info.chain_id,
          height: info.latest_height,
          finalized: info.finalized_height,
          validators: vals?.validators?.length ?? null,
          asset: info.native_asset,
        });
        setOnline(true);
      } catch { if (live) setOnline(false); }
    };
    load();
    const t = setInterval(load, 8000);
    return () => { live = false; clearInterval(t); };
  }, []);

  const quorum = s?.validators ? Math.floor((s.validators * 2) / 3) + 1 : null;

  return (
    <section className="stats" aria-label="Live network stats">
      <div className="stats-head">
        <span className={`sdot ${online ? "on" : ""}`} />
        <b>{online === null ? "Connecting to network" : online ? "Live on mainnet" : "Network unreachable"}</b>
        {s?.chain && <em>{s.chain}</em>}
      </div>
      <div className="stats-grid">
        <div><small>Height</small><b>{n(s?.height)}</b><span>latest block</span></div>
        <div><small>Finalized</small><b>{n(s?.finalized)}</b><span>two-thirds quorum</span></div>
        <div><small>Validators</small><b>{n(s?.validators)}</b><span>{quorum ? `${quorum} of ${s.validators} sign` : "signing votes"}</span></div>
        <div><small>Native asset</small><b>{s?.asset?.symbol ?? "WSK"}</b><span>{s?.asset?.decimals ?? 6} decimals</span></div>
      </div>
    </section>
  );
}
