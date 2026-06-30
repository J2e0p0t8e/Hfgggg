'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { href: '/transfer', label: 'Transferts', icon: '⚡' },
  { href: '/savings', label: 'Épargne', icon: '🏦' },
  { href: '/cashu', label: 'Cashu', icon: '🪙' },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      {/* ── Mobile top bar ── */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 flex items-center justify-between px-4 bg-[#111111] border-b border-[#2a2a2a]">
        <div className="flex items-center gap-2">
          <img src="/logo.jpeg" alt="MaTrust" className="w-8 h-8 rounded-lg object-cover" />
          <span className="font-bold text-white text-lg">MaTrust</span>
        </div>
        <button
          onClick={() => setOpen(!open)}
          aria-label="Menu"
          className="text-white text-2xl w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#2a2a2a] transition-colors"
        >
          {open ? '✕' : '☰'}
        </button>
      </header>

      {/* ── Mobile overlay ── */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/60"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Sidebar panel ── */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64
          bg-[#111111] border-r border-[#2a2a2a]
          flex flex-col
          transform transition-transform duration-200 ease-in-out
          ${open ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-6 border-b border-[#2a2a2a] shrink-0">
          <img src="/logo.jpeg" alt="MaTrust" className="w-10 h-10 rounded-xl object-cover" />
          <span className="text-xl font-bold text-white">MaTrust</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`
                flex items-center gap-3 px-4 py-3 rounded-xl
                transition-colors duration-150 text-sm font-medium
                ${
                  isActive(link.href)
                    ? 'bg-[#f7931a]/10 text-[#f7931a]'
                    : 'text-[#888888] hover:bg-[#2a2a2a] hover:text-white'
                }
              `}
            >
              <span className="text-lg">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-[#2a2a2a] flex items-center gap-3 shrink-0">
          <UserButton />
          <span className="text-[#888888] text-sm">Mon compte</span>
        </div>
      </aside>
    </>
  );
}
