import ganache from "ganache";
import { ethers } from "ethers";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const art = (n) => JSON.parse(readFileSync(new URL(`../build/${n}.json`, import.meta.url), "utf8"));
const E = ethers.parseEther;
const provider = new ethers.BrowserProvider(ganache.provider({ logging: { quiet: true }, chain: { hardfork: "shanghai" }, wallet: { totalAccounts: 5, defaultBalance: 100000, seed: "intertrain-test" } }));
const [creator, alice, bob] = await Promise.all([0, 1, 2].map((i) => provider.getSigner(i)));
const deadline = () => Math.floor(Date.now() / 1000) + 600;
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log("  ok  ", name); } catch (e) { console.log("  FAIL", name, "\n      ", e.shortMessage || e.message); process.exitCode = 1; } };
const reverts = async (p, text) => { try { await p; } catch (e) { const m = (e.shortMessage || "") + (e.message || "") + JSON.stringify(e.info ?? {}); assert.ok(m.includes(text), `expected revert "${text}", got: ${m.slice(0, 200)}`); return; } assert.fail(`expected revert "${text}"`); };

const lp = art("WskLaunchpad"), tk = art("LaunchToken");
const F = new ethers.ContractFactory(lp.abi, lp.bytecode, creator);
const pad = await (await F.deploy(E("0.001"))).waitForDeployment();
const padA = await pad.getAddress();
const as = (s) => pad.connect(s);
const token = (a, s = creator) => new ethers.Contract(a, tk.abi, s);

async function launch(seed = "10", supply = E("1000000"), bps = 0, from = creator) {
  const tx = await as(from).launch("Moon Coin", "MOON", supply, bps, { value: E(seed) });
  const rc = await tx.wait();
  const ev = rc.logs.map((l) => { try { return pad.interface.parseLog(l); } catch { return null; } }).find((e) => e?.name === "Launched");
  return ev.args.token;
}

console.log("WskLaunchpad");

await test("launch seeds the pool and locks the creator's liquidity", async () => {
  const t = await launch("10", E("1000000"), 1000); // creator keeps 10%
  const p = await pad.pools(t);
  assert.equal(p.wsk, E("10"));
  assert.equal(p.tok, E("900000"));
  assert.equal(await token(t).balanceOf(await creator.getAddress()), E("100000"));
  assert.equal(await token(t).balanceOf(padA), E("900000"));
  assert.equal(await pad.sharesOf(t, await creator.getAddress()), 0n);   // nothing the creator can withdraw
  assert.equal(await pad.sharesOf(t, "0x000000000000000000000000000000000000dEaD"), p.shares);
  assert.equal(await token(t).totalSupply(), E("1000000"));
});

await test("launch rejects a tiny seed, bad share, bad names", async () => {
  await reverts(as(creator).launch("A", "A", E("1000000"), 0, { value: 1n }), "seed too small");
  await reverts(as(creator).launch("A", "A", E("1000000"), 2001, { value: E("1") }), "creator share");
  await reverts(as(creator).launch("", "A", E("1000000"), 0, { value: E("1") }), "name");
  await reverts(as(creator).launch("A", "", E("1000000"), 0, { value: E("1") }), "symbol");
  await reverts(as(creator).launch("A", "A", 5n, 0, { value: E("1") }), "supply");
});

await test("buy: price rises, fee stays in the pool, k never falls", async () => {
  const t = await launch("10", E("1000000"), 0);
  const before = await pad.pools(t);
  const k0 = before.wsk * before.tok;
  const quote = await pad.quoteBuy(t, E("1"));
  await (await as(alice).buy(t, quote, deadline(), { value: E("1") })).wait();
  assert.equal(await token(t).balanceOf(await alice.getAddress()), quote);
  const after = await pad.pools(t);
  assert.equal(after.wsk, E("11"));
  assert.ok(after.wsk * after.tok >= k0, "k fell");
  assert.ok(quote < (E("1") * before.tok) / before.wsk, "no price impact");
});

await test("buy: slippage and deadline are enforced", async () => {
  const t = await launch("10");
  const quote = await pad.quoteBuy(t, E("1"));
  await reverts(as(alice).buy(t, quote + 1n, deadline(), { value: E("1") }), "slippage");
  await reverts(as(alice).buy(t, 0n, 1, { value: E("1") }), "expired");
  await reverts(as(alice).buy(t, 0n, deadline(), { value: 0 }), "no WSK");
});

await test("sell: needs approval, pays WSK, round trip loses only the fee", async () => {
  const t = await launch("10");
  const a = await alice.getAddress();
  await (await as(alice).buy(t, 0n, deadline(), { value: E("1") })).wait();
  const held = await token(t).balanceOf(a);
  await reverts(as(alice).sell(t, held, 0n, deadline()), "allowance");
  await (await token(t, alice).approve(padA, held)).wait();
  const quote = await pad.quoteSell(t, held);
  await (await as(alice).sell(t, held, quote, deadline())).wait();
  assert.equal(await token(t).balanceOf(a), 0n);
  assert.ok(quote < E("1") && quote > E("0.99"), `round trip returned ${ethers.formatEther(quote)}`);
});

await test("unknown tokens cannot be traded here", async () => {
  const stranger = await (await new ethers.ContractFactory(tk.abi, tk.bytecode, creator).deploy("X", "X", E("1000"), await creator.getAddress())).waitForDeployment();
  await reverts(as(alice).buy(await stranger.getAddress(), 0n, deadline(), { value: E("1") }), "unknown token");
});

await test("addLiquidity / removeLiquidity: a provider gets their share back", async () => {
  const t = await launch("10", E("1000000"), 0);
  const b = await bob.getAddress();
  await (await as(alice).buy(t, 0n, deadline(), { value: E("5") })).wait();      // alice holds tokens to seed bob
  const alicesTokens = await token(t).balanceOf(await alice.getAddress());
  await (await token(t, alice).transfer(b, alicesTokens)).wait();
  await (await token(t, bob).approve(padA, ethers.MaxUint256)).wait();
  const pool0 = await pad.pools(t);
  const tx = await as(bob).addLiquidity(t, ethers.MaxUint256, 0n, deadline(), { value: E("3") });
  await tx.wait();
  const shares = await pad.sharesOf(t, b);
  assert.ok(shares > 0n);
  const pool1 = await pad.pools(t);
  assert.equal(pool1.wsk, pool0.wsk + E("3"));
  const wskBefore = await provider.getBalance(b);
  const rc = await (await as(bob).removeLiquidity(t, shares, 0n, 0n, deadline())).wait();
  const got = (await provider.getBalance(b)) - wskBefore + rc.gasUsed * rc.gasPrice;
  assert.ok(got >= E("3") - E("0.0001") && got <= E("3") + E("0.01"), `got ${ethers.formatEther(got)}`);
  await reverts(as(bob).removeLiquidity(t, 1n, 0n, 0n, deadline()), "shares");
});

await test("the creator cannot pull the seed liquidity", async () => {
  const t = await launch("10");
  await reverts(as(creator).removeLiquidity(t, 1n, 0n, 0n, deadline()), "shares");
});

await test("invariants hold over a random sequence of trades", async () => {
  const t = await launch("20", E("1000000"), 500);
  const signers = [alice, bob];
  for (const s of signers) await (await token(t, s).approve(padA, ethers.MaxUint256)).wait();
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let k = (await pad.pools(t)).wsk * (await pad.pools(t)).tok;
  for (let i = 0; i < 60; i++) {
    const s = signers[i % 2], a = await s.getAddress();
    if (rnd() < 0.55) {
      await (await as(s).buy(t, 0n, deadline(), { value: E((0.05 + rnd() * 2).toFixed(4)) })).wait();
    } else {
      const held = await token(t).balanceOf(a);
      if (held > 0n) await (await as(s).sell(t, held / 3n + 1n, 0n, deadline())).wait();
    }
    const p = await pad.pools(t);
    assert.ok(p.wsk * p.tok >= k, `k fell on step ${i}`); k = p.wsk * p.tok;
    assert.ok((await provider.getBalance(padA)) >= p.wsk, "contract holds less WSK than the pool claims");
    assert.ok((await token(t).balanceOf(padA)) >= p.tok, "contract holds fewer tokens than the pool claims");
  }
});

console.log(`\n${passed} passed${process.exitCode ? ", with failures" : ""}`);
process.exit(process.exitCode ?? 0);
