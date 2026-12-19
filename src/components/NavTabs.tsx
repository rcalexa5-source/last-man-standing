"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavTabs({ base, joined }: { base: string; joined: boolean }) {
  const path = usePathname();
  const tabs = [
    ["", "League"],
    ...(joined ? [["/pick", "Make your pick"]] : [["/join", "Join"]]),
    ["/standings", "Standings"],
    ["/invite", "Invite"],
  ];
  return (
    <nav className="tabs" aria-label="League">
      {tabs.map(([href, label]) => (
        <Link key={href} href={base + href} aria-current={path === base + href ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
