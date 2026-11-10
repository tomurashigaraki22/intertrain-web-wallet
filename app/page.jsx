import Image from "next/image";
import LiveStats from "./LiveStats";
import Scene from "./Scene";
import TransferStory from "./TransferStory";
import AddressStack from "./AddressStack";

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
          <div className="hero-copy">
          <p className="tag"><span />Mainnet intertrain-1 is live</p>
          <h1>The wallet for<br /><i>Intertrain.</i></h1>
          <p className="lead">Send WSK, manage your tokens and sign everything on your own device. One address holds every asset, and finality is a fact, not a wait.</p>
          <div className="cta">
            <a className="btn" href="/wallet">Create wallet <Arrow /></a>
            <a className="btn ghost" href="/wallet#import">Import existing</a>
          </div>
          </div>
          <Scene />

        </section>

        <LiveStats />

        <TransferStory />

        <AddressStack />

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
