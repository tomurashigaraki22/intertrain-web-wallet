"use client";
import { useEffect } from "react";

// There is no marketing page: the site is the wallet. nginx redirects "/" too; this covers anything else.
export default function Home() {
  useEffect(() => {
    location.replace("/wallet/");
  }, []);
  return (
    <noscript>
      <a href="/wallet/">Open the wallet</a>
    </noscript>
  );
}
