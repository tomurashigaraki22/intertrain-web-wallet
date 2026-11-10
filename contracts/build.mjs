import solc from "solc";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const src = readFileSync(new URL("./src/Launchpad.sol", import.meta.url), "utf8");
const input = { language: "Solidity", sources: { "Launchpad.sol": { content: src } },
  settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "paris", outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errs = (out.errors || []);
for (const e of errs) console.log(e.severity.toUpperCase() + ": " + e.formattedMessage.trim());
if (errs.some((e) => e.severity === "error")) process.exit(1);
mkdirSync(new URL("./build/", import.meta.url), { recursive: true });
for (const [name, c] of Object.entries(out.contracts["Launchpad.sol"])) {
  writeFileSync(new URL(`./build/${name}.json`, import.meta.url), JSON.stringify({ abi: c.abi, bytecode: "0x" + c.evm.bytecode.object }));
  console.log("built", name, (c.evm.bytecode.object.length / 2) + " bytes");
}
