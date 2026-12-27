"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { BrandLockup } from "./BrandLockup";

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
  const [pinnedMenu, setPinnedMenu] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuBtnRefs = useRef(new Map<string, HTMLButtonElement>());

  const closeMenus = () => {
    setPinnedMenu(null);
    setOpenMenu(null);
  };

  const closeDrawer = () => {
    setOpen(false);
    burgerRef.current?.focus();
  };

  useEffect(() => {
    closeMenus();
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeMenus();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const btn = menuBtnRefs.current.get(openMenu);
        closeMenus();
        btn?.focus();
      }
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
    closeRef.current?.focus();
    const background = document.querySelectorAll("#main-content, footer");
    background.forEach((el) => el.setAttribute("inert", ""));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        burgerRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      background.forEach((el) => el.removeAttribute("inert"));
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const isActive = (href: string) =>
    href !== "#" && (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // split the menu around the centered logo (RTL: start = right side)
  const mid = Math.ceil(nav.length / 2);

  const renderItem = (item: NavLink, end: boolean, idx: number) => {
    const active = isActive(item.href);
    const hasActiveChild = Boolean(item.children?.some((c) => isActive(c.href)));
    const linkCls =
      "kprc-header-link" + (active || hasActiveChild ? " kprc-header-link--active" : "");
    if (item.children?.length) {
      const menuOpen = openMenu === item.title;
      const dropdownId = `kprc-dropdown-${idx}`;
      return (
        <div
          className={`relative group${menuOpen ? " is-menu-open" : ""}`}
          key={item.title}
          onMouseEnter={() => {
            setPinnedMenu((cur) => (cur === item.title ? cur : null));
            setOpenMenu(item.title);
          }}
          onMouseLeave={() => {
            if (pinnedMenu !== item.title) {
              setOpenMenu((cur) => (cur === item.title ? null : cur));
            }
          }}
        >
          <button
            type="button"
            ref={(el) => {
              if (el) menuBtnRefs.current.set(item.title, el);
              else menuBtnRefs.current.delete(item.title);
            }}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-controls={dropdownId}
            className={linkCls}
            onClick={() => {
              if (pinnedMenu === item.title) {
                closeMenus();
              } else {
                setPinnedMenu(item.title);
                setOpenMenu(item.title);
              }
            }}
          >
            <span>{item.title}</span>
            <Icon name="chevronDown" className="icon text-sm kprc-nav-chevron" />
          </button>
          <div
            id={dropdownId}
            className={
              "hidden kprc-dropdown-wrap absolute top-full z-20" +
              (end ? " kprc-dropdown-wrap--end" : " kprc-dropdown-wrap--start")
            }
          >
            <div className="kprc-dropdown p-2 flex flex-col min-w-64 gap-1">
              {item.children.map((child) => (
                <Link
                  key={child.title}
                  href={child.href}
                  aria-current={isActive(child.href) ? "page" : undefined}
                  onClick={closeMenus}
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
          {nav.slice(0, mid).map((i, idx) => renderItem(i, false, idx))}
        </nav>

        <Link
          href="/"
          aria-label="صفحه اصلی پتروپالایش کنگان"
          aria-current={pathname === "/" ? "page" : undefined}
          className="kprc-header-logo shrink-0"
        >
          <BrandLockup variant="dark" />
        </Link>

        <nav
          aria-label="منوی اصلی ادامه"
          className="kprc-header-nav kprc-header-nav--end"
        >
          {nav.slice(mid).map((i, idx) => renderItem(i, true, mid + idx))}
        </nav>

        <button
          type="button"
          ref={burgerRef}
          aria-label={open ? "بستن منو" : "باز کردن منو"}
          aria-expanded={open}
          aria-controls="kprc-mobile-drawer"
          onClick={() => (open ? closeDrawer() : setOpen(true))}
          className="kprc-menu-burger self-center kprc-touch-target ms-auto items-center justify-center bg-transparent border-none text-primary-500 cursor-pointer flex"
        >
          <Icon name="hamburger" className="icon text-4xl" />
        </button>
      </div>

      {open ? (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer();
          }}
          className="flex fixed inset-0 h-dvh kprc-drawer-backdrop backdrop-blur-sm"
        >
          <div
            ref={drawerRef}
            id="kprc-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="منوی ناوبری"
            className="flex flex-col w-74 max-w-80 shadow-2xl bg-white h-full text-black-500 text-lg overflow-y-auto scrollbar-thin overscroll-contain"
          >
            <div className="flex items-center justify-between p-4 border-b-1 border-b-solid border-b-gray-200 bg-primary-900 text-white">
              <BrandLockup variant="light" size="sm" />
              <button
                type="button"
                ref={closeRef}
                aria-label="بستن منو"
                onClick={closeDrawer}
                className="kprc-touch-target flex items-center justify-center bg-transparent border-none text-white cursor-pointer"
              >
                <Icon name="closeCircle" className="w-6 h-6" />
              </button>
            </div>
            {nav.map((item, idx) => {
              if (item.children?.length) {
                const hasActiveChild = item.children.some((c) => isActive(c.href));
                const isOpen = expanded[item.title] ?? hasActiveChild;
                const submenuId = `kprc-submenu-${idx}`;
                return (
                  <div className="flex flex-col text-base" key={item.title}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={submenuId}
                      onClick={() =>
                        setExpanded((prev) => ({
                          ...prev,
                          [item.title]: !isOpen,
                        }))
                      }
                      className={`flex justify-between items-center border-b-1 border-b-solid border-b-gray-200 p-4 kprc-touch-target bg-transparent border-0 cursor-pointer w-full ${
                        hasActiveChild ? "text-primary-200" : "text-black-500"
                      }`}
                    >
                      <span className="text-sm font-bold">{item.title}</span>
                      <Icon
                        name="chevronLeft"
                        className={`icon text-sm ${isOpen ? "kprc-rotate-90" : ""}`}
                      />
                    </button>
                    <div
                      id={submenuId}
                      className={`${isOpen ? "flex" : "hidden"} ps-4 flex-col bg-gray-50`}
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
