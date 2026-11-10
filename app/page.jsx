import Image from "next/image";
import LiveStats from "./LiveStats";

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const facts = ["Ed25519 signing", "Two-thirds quorum finality", "One wsk1… address", "Native token standard", "BIP-39 recovery", "Keys stay in your browser", "Mainnet intertrain-1"];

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
          <a href="#send">Wallet</a><a href="#tokens">Tokens</a><a href="#custody">Security</a>
        </nav>
        <a className="btn sm" href="/wallet">Open wallet</a>
      </header>

      <main id="top">
        <section className="hero">
          <div className="glow" />
          <p className="tag"><span />Mainnet intertrain-1 is live</p>
          <h1>The wallet<br />for <i>Intertrain.</i></h1>
          <p className="lead">Send WSK, manage your tokens and sign everything on your own device. One address holds every asset, and finality is a fact, not a wait.</p>
          <div className="cta">
            <a className="btn" href="/wallet">Create wallet <Arrow /></a>
            <a className="btn ghost" href="/wallet#import">Import existing</a>
          </div>

          <div className="device">
            <div className="dtop"><span /><span /><span /><em>wallet · sample data</em></div>
            <div className="dbody">
              <div className="left">
                <small>Balance</small>
                <div className="big">1,250.<span>00 WSK</span></div>
                <p className="up">Finalized · block committed</p>
                <Spark />
                <div className="acts">
                  {["Send", "Receive", "Tokens", "Activity"].map((a) => <button key={a} tabIndex={-1}>{a}</button>)}
                </div>
              </div>
              <div className="right">
                <small>Your wsk1… address holds</small>
                <Row c="linear-gradient(135deg,#f7d35a,#e0a416)" name="WSK" amt="Native asset" usd="1,250.00" />
                <Row c="#3a3321" name="Sample token A" amt="Custom token" usd="5,000" />
                <Row c="#2d2818" name="Sample token B" amt="Custom token" usd="320" />
                <Row c="#1f1b10" name="Wrapped assets" amt="When bridges go live" usd="—" />
              </div>
            </div>
          </div>
        </section>

        <LiveStats />

        <div className="marquee" aria-label="Protocol facts">
          <div>{[...facts, ...facts].map((c, i) => <span key={i}>{c}</span>)}</div>
        </div>

        <section className="bento">
          <h2>Built for the chain<br />it was made for.</h2>

          <div className="grid">
            <article id="send" className="tile wide">
              <h3>Send WSK</h3>
              <p>WSK is the settlement and fee asset. Enter an address and an amount, check the fee, and sign locally.</p>
              <div className="swap">
                <div className="leg"><small>To</small><b>wsk1q8…4tmz</b></div>
                <div className="flip"><Arrow /></div>
                <div className="leg"><small>Amount</small><b>25.00 <em>WSK</em></b></div>
                <div className="meta"><span>Signed on your device</span><span>Nonce-ordered</span></div>
              </div>
            </article>

            <article id="tokens" className="tile">
              <h3>One address, every asset</h3>
              <p>Native WSK, custom tokens and wrapped assets all live under a single address. No juggling wallets.</p>
              <div className="words" style={{gridTemplateColumns:"1fr"}}>
                <span><i>WSK</i>native</span><span><i>TOKEN</i>custom</span><span><i>wUSDC</i>wrapped</span>
              </div>
            </article>

            <article id="custody" className="tile">
              <h3>Keys never leave the browser</h3>
              <p>Recovery material lives in an encrypted, browser-local vault. The node only ever sees a finished signature.</p>
              <div className="words">{["orbit", "amber", "linen", "tiger", "ocean", "plume"].map((w, i) => <span key={w}><i>{i + 1}</i>{w}</span>)}</div>
            </article>

            <article className="tile wide dark">
              <h3>Finality you can point at</h3>
              <p>Validators sign votes, and a two-thirds quorum finalises each block. Every transaction is verifiable on the public explorer.</p>
              <a className="link" href="https://explorer.intertrain.online">Open explorer <Arrow /></a>
            </article>
          </div>
          <p className="note">WSK is minted against bridged USDC at a fixed 1 USDC = 1 WSK. The USDC bridge is live.</p>
        </section>

        <section className="final">
          <Image src="/logo.png" alt="" width={64} height={59} />
          <h2>Open your Intertrain wallet.</h2>
          <a className="btn" href="/wallet">Create wallet <Arrow /></a>
        </section>
      </main>

      <footer>
        <span>© 2026 Intertrain Wallet</span>
        <a href="https://intertrain.online">intertrain.online</a>
        <span>Never share your recovery phrase.</span>
      </footer>
    </>
  );
}
