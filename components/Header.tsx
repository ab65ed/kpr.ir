"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type NavLink = { title: string; href: string; children?: { title: string; href: string }[] };



/**
 * Header — floating centered white bar, logo in the middle of the bar,
 * menu split around the logo (sarvakazar.com reference, 2026-11-21),
 * adapted to the KPRC palette: near-solid luminous white bar, dark
 * brand-green items, soft mint border + shadow. Mobile: logo + burger
 * in the same bar, drawer unchanged.
 * Styles: `.kprc-header-*` rules in app/globals.css.
 */
export function Header({ nav }: { nav: NavLink[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 20 : y > 48));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) =>
    href !== "#" && (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // split the menu around the centered logo (RTL: start = right side)
  const mid = Math.ceil(nav.length / 2);

  const renderItem = (item: NavLink, end: boolean) => {
    const active = isActive(item.href);
    const hasActiveChild = Boolean(item.children?.some((c) => isActive(c.href)));
    const linkCls =
      "kprc-header-link" + (active || hasActiveChild ? " kprc-header-link--active" : "");
    if (item.children?.length) {
      const menuOpen = openMenu === item.title;
      return (
        <div
          className={`relative group${menuOpen ? " is-menu-open" : ""}`}
          key={item.title}
        >
          <button
            type="button"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            className={linkCls}
            onClick={() =>
              setOpenMenu((cur) => (cur === item.title ? null : item.title))
            }
          >
            <span>{item.title}</span>
            <Icon name="chevronDown" className="icon text-sm kprc-nav-chevron" />
          </button>
          <div
            className={
              "hidden group-hover:flex kprc-dropdown-wrap absolute top-full z-20" +
              (end ? " kprc-dropdown-wrap--end" : " kprc-dropdown-wrap--start")
            }
          >
            <div className="kprc-dropdown p-2 flex flex-col min-w-64 gap-1">
              {item.children.map((child) => (
                <Link
                  key={child.title}
                  href={child.href}
                  aria-current={isActive(child.href) ? "page" : undefined}
                  onClick={() => setOpenMenu(null)}
                  className={`kprc-dropdown-link ${
                    isActive(child.href) ? "kprc-dropdown-link--active" : ""
                  }`}
                >
                  <span>{child.title}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      );
    }
    return (
      <Link
        key={item.title}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={linkCls}
      >
        {item.title}
      </Link>
    );
  };

  return (
    <header ref={headerRef} className={`kprc-header z-99${scrolled ? " is-scrolled" : ""}`}>
      <div className="kprc-header-bar">
        <nav
          aria-label="منوی اصلی"
          className="kprc-header-nav kprc-header-nav--start"
        >
          {nav.slice(0, mid).map((i) => renderItem(i, false))}
        </nav>

        <Link
          href="/"
          aria-label="صفحه اصلی پتروپالایش کنگان"
          aria-current={pathname === "/" ? "page" : undefined}
          className="kprc-header-logo shrink-0"
        >
          <img
            alt="لوگوی پتروپالایش کنگان"
            className="object-contain"
            loading="lazy"
            src="/images/logo.png"
          />
        </Link>

        <nav
          aria-label="منوی اصلی ادامه"
          className="kprc-header-nav kprc-header-nav--end"
        >
          {nav.slice(mid).map((i) => renderItem(i, true))}
        </nav>

        <button
          type="button"
          aria-label="باز کردن منو"
          onClick={() => setOpen(true)}
          className="kprc-menu-burger self-center kprc-touch-target ms-auto items-center justify-center bg-transparent border-none text-primary-500 cursor-pointer flex"
        >
          <Icon name="hamburger" className="icon text-4xl" />
        </button>
      </div>

      {open ? (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          className="flex fixed inset-0 h-dvh kprc-drawer-backdrop backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="منوی ناوبری"
            className="flex flex-col w-74 max-w-80 shadow-2xl bg-white h-full text-black-500 text-lg overflow-y-auto scrollbar-thin overscroll-contain"
          >
            <div className="flex items-center justify-between p-4 border-b-1 border-b-solid border-b-gray-200 bg-primary-900 text-white">
              <img alt="لوگوی پتروپالایش کنگان" className="kprc-logo-mobile object-contain" src="/images/logo.png" />
              <button
                type="button"
                aria-label="بستن منو"
                onClick={() => setOpen(false)}
                className="kprc-touch-target flex items-center justify-center bg-transparent border-none text-white cursor-pointer"
              >
                <Icon name="closeCircle" className="w-6 h-6" />
              </button>
            </div>
            {nav.map((item) => {
              if (item.children?.length) {
                const isOpen = Boolean(expanded[item.title]);
                const hasActiveChild = item.children.some((c) => isActive(c.href));
                return (
                  <div className="flex flex-col text-base" key={item.title}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => ({
                          ...prev,
                          [item.title]: !prev[item.title],
                        }))
                      }
                      className={`flex justify-between items-center border-b-1 border-b-solid border-b-gray-200 p-4 kprc-touch-target bg-transparent border-0 cursor-pointer w-full ${
                        hasActiveChild ? "text-primary-200" : "text-black-500"
                      }`}
                    >
                      <span className="text-sm font-bold">{item.title}</span>
                      <Icon
                        name="chevronLeft"
                        className={`icon text-sm ${isOpen || hasActiveChild ? "kprc-rotate-90" : ""}`}
                      />
                    </button>
                    <div
                      aria-open={isOpen || hasActiveChild}
                      className="aria-[open=true]:flex ps-4 hidden flex-col bg-gray-50"
                    >
                      {item.children.map((child) => (
                        <Link
                          key={child.title}
                          href={child.href}
                          onClick={() => setOpen(false)}
                          className={
                            (isActive(child.href) ? "text-primary-200 font-bold " : "text-black-500 ") +
                            "flex justify-between items-center border-b-1 border-b-solid border-b-gray-200 p-3 kprc-touch-target"
                          }
                        >
                          <span className="text-sm font-medium">{child.title}</span>
                          <Icon name="chevronLeft" className="icon text-sm" />
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={
                    (isActive(item.href) ? "text-primary-200 font-bold " : "text-black-500 ") +
                    "flex justify-between items-center border-b-1 border-b-solid border-b-gray-200 p-4 kprc-touch-target"
                  }
                >
                  <span className="text-sm font-bold">{item.title}</span>
                  <Icon name="chevronLeft" className="icon text-sm" />
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </header>
  );
}
