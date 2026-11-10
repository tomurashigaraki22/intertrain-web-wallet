import Image from "next/image";

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const chains = ["Intertrain", "Solana", "Ethereum", "Base", "Arbitrum", "Polygon", "BNB Chain", "Optimism"];

function Spark({ up = true }) {
  return (
    <svg viewBox="0 0 120 36" className="spark" aria-hidden>
      <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f5c842" stopOpacity=".35" /><stop offset="1" stopColor="#f5c842" stopOpacity="0" /></linearGradient></defs>
      <path d="M0 28 L12 24 L24 26 L36 18 L48 21 L60 12 L72 16 L84 8 L96 11 L108 4 L120 6 L120 36 L0 36Z" fill="url(#g)" />
      <path d="M0 28 L12 24 L24 26 L36 18 L48 21 L60 12 L72 16 L84 8 L96 11 L108 4 L120 6" fill="none" stroke="#f5c842" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Row({ c, name, amt, usd, up }) {
  return (
    <div className="row">
      <span className="coin" style={{ background: c }} />
      <div><b>{name}</b><small>{amt}</small></div>
      <div className="r"><b>{usd}</b><small className={up ? "up" : ""}>{up ? "+" : ""}{up || "0.0%"}</small></div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header className="nav">
        <a className="brand" href="#top"><Image src="/logo.png" alt="" width={28} height={26} />Intertrain</a>
        <nav>
          <a href="#swap">Swap</a><a href="#bridge">Bridge</a><a href="#custody">Security</a>
        </nav>
        <a className="btn sm" href="/wallet">Open wallet</a>
      </header>

      <main id="top">
        <section className="hero">
          <div className="glow" />
          <p className="tag"><span />Mainnet live</p>
          <h1>Every chain.<br /><i>One wallet.</i></h1>
          <p className="lead">Hold, swap and bridge across networks without leaving a single screen. Self-custody, in your browser, in under a minute.</p>
          <div className="cta">
            <a className="btn" href="/wallet">Create wallet <Arrow /></a>
            <a className="btn ghost" href="/wallet#import">Import existing</a>
          </div>

          <div className="device">
            <div className="dtop"><span /><span /><span /><em>wallet.intertrain</em></div>
            <div className="dbody">
              <div className="left">
                <small>Portfolio</small>
                <div className="big">$12,480.<span>32</span></div>
                <p className="up">+ $286.10 · 2.3% today</p>
                <Spark />
                <div className="acts">
                  {["Send", "Receive", "Swap", "Bridge"].map((a) => <button key={a} tabIndex={-1}>{a}</button>)}
                </div>
              </div>
              <div className="right">
                <small>Assets</small>
                <Row c="linear-gradient(135deg,#f7d35a,#e0a416)" name="Intertrain" amt="4,210 ITT" usd="$6,315" up="3.1%" />
                <Row c="#2775ca" name="USDC" amt="3,400.00" usd="$3,400" />
                <Row c="linear-gradient(135deg,#9945ff,#19fb9b)" name="Solana" amt="18.4 SOL" usd="$2,019" up="1.2%" />
                <Row c="#627eea" name="Ethereum" amt="0.24 ETH" usd="$746" up="0.8%" />
              </div>
            </div>
          </div>
        </section>

        <div className="marquee" aria-label="Supported chains">
          <div>{[...chains, ...chains].map((c, i) => <span key={i}>{c}</span>)}</div>
        </div>

        <section className="bento">
          <h2>Built to move value,<br />not just hold it.</h2>

          <div className="grid">
            <article id="swap" className="tile wide">
              <h3>Swap at a glance</h3>
              <p>Pick two assets, see the rate and fee, confirm. That is the whole flow.</p>
              <div className="swap">
                <div className="leg"><small>You pay</small><b>250 <em>USDC</em></b></div>
                <div className="flip"><Arrow /></div>
                <div className="leg"><small>You get</small><b>1.62 <em>SOL</em></b></div>
                <div className="meta"><span>Rate 1 SOL = 154.3 USDC</span><span>Fee $0.04</span></div>
              </div>
            </article>

            <article id="bridge" className="tile">
              <h3>Bridge across chains</h3>
              <p>One flow, live status end to end.</p>
              <svg viewBox="0 0 260 90" className="route" aria-hidden>
                <circle cx="30" cy="45" r="16" fill="#2775ca" /><circle cx="230" cy="45" r="16" fill="#f5c842" />
                <path d="M46 45 H214" stroke="#f5c842" strokeWidth="2" strokeDasharray="5 6" />
                <circle cx="130" cy="45" r="7" fill="#f5c842"><animate attributeName="cx" values="60;200;60" dur="4s" repeatCount="indefinite" /></circle>
              </svg>
            </article>

            <article id="custody" className="tile">
              <h3>You hold the keys</h3>
              <p>Your recovery phrase is encrypted on your device. We never see it, and nobody can recover it for you.</p>
              <div className="words">{["orbit", "amber", "linen", "tiger", "ocean", "plume"].map((w, i) => <span key={w}><i>{i + 1}</i>{w}</span>)}</div>
            </article>

            <article className="tile wide dark">
              <h3>Fully transparent</h3>
              <p>Every transaction is verifiable on the public explorer. See exactly what you signed and where it went.</p>
              <a className="link" href="https://explorer.intertrain.online">Open explorer <Arrow /></a>
            </article>
          </div>
        </section>

        <section className="final">
          <Image src="/logo.png" alt="" width={64} height={59} />
          <h2>Make your first move.</h2>
          <a className="btn" href="/wallet">Create wallet <Arrow /></a>
        </section>
      </main>

      <footer>
        <span>© 2026 Intertrain Wallet</span>
        <span>Never share your recovery phrase.</span>
      </footer>
    </>
  );
}
