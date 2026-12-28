"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { BrandLockup } from "./BrandLockup";

type NavLink = { title: string; href: string; children?: { title: string; href: string }[] };

/**
 * Header — full-width institutional bar: brand lockup at the start edge,
 * inline nav at the end edge, condensed (not floating) once the page scrolls.
 * Below 1024px the nav moves into a side sheet under the bar, opened by a
 * burger that morphs into its close control.
 * Styles: `.kprc-header-*`, `.kprc-nav-*`, `.kprc-burger*`, `.kprc-sheet-*`
 * in app/globals.css.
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
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuBtnRefs = useRef(new Map<string, HTMLButtonElement>());

  const closeMenus = () => {
    setPinnedMenu(null);
    setOpenMenu(null);
  };

  const closeSheet = () => {
    setOpen(false);
    burgerRef.current?.focus();
  };

  useEffect(() => {
    closeMenus();
    setOpen(false);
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
    sheetRef.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
      ?.focus();
    const background = document.querySelectorAll("#main-content, footer");
    background.forEach((el) => el.setAttribute("inert", ""));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSheet();
        return;
      }
      if (e.key !== "Tab" || !headerRef.current) return;
      // The sheet is modal, but the bar (brand + toggle) stays operable,
      // so the focus loop covers every visible control in the header.
      const focusables = Array.from(
        headerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length < 2) return;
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

  // The sheet only exists below the desktop breakpoint: if the viewport
  // widens past it while open, drop the sheet instead of stranding it.
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, [open]);

  const isActive = (href: string) =>
    href !== "#" && (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const renderItem = (item: NavLink, idx: number) => {
    const active = isActive(item.href);
    const hasActiveChild = Boolean(item.children?.some((c) => isActive(c.href)));
    const linkCls =
      "kprc-header-link" + (active || hasActiveChild ? " kprc-header-link--active" : "");
    if (!item.children?.length) {
      return (
        <div className="kprc-nav-item" key={item.title}>
          <Link href={item.href} aria-current={active ? "page" : undefined} className={linkCls}>
            {item.title}
          </Link>
        </div>
      );
    }
    const menuOpen = openMenu === item.title;
    const dropdownId = `kprc-dropdown-${idx}`;
    // Items on the end (left) half open from their left edge so the
    // panel never overflows the viewport.
    const anchor = idx >= Math.ceil(nav.length / 2) ? "end" : "start";
    return (
      <div
        key={item.title}
        className={`kprc-nav-item${menuOpen ? " is-menu-open" : ""}`}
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
          <Icon name="chevronDown" className="kprc-nav-chevron" />
        </button>
        <div
          id={dropdownId}
          className={`kprc-dropdown-wrap kprc-dropdown-wrap--${anchor}`}
        >
          <div className="kprc-dropdown">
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
                {child.title}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <header ref={headerRef} className={`kprc-header z-99${scrolled ? " is-scrolled" : ""}`}>
      <div className="kprc-header-bar">
        <Link
          href="/"
          aria-label="صفحه اصلی پتروپالایش کنگان"
          aria-current={pathname === "/" ? "page" : undefined}
          className="kprc-header-logo"
        >
          <BrandLockup variant="dark" />
        </Link>

        <nav aria-label="منوی اصلی" className="kprc-header-nav">
          {nav.map((item, idx) => renderItem(item, idx))}
        </nav>

        <button
          type="button"
          ref={burgerRef}
          className="kprc-burger"
          aria-label={open ? "بستن منو" : "باز کردن منو"}
          aria-expanded={open}
          aria-controls="kprc-sheet"
          onClick={() => (open ? closeSheet() : setOpen(true))}
        >
          <span className="kprc-burger__box" aria-hidden="true">
            <span className="kprc-burger__bar" />
            <span className="kprc-burger__bar" />
            <span className="kprc-burger__bar" />
          </span>
        </button>
      </div>

      <div
        aria-hidden="true"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSheet();
        }}
        className={`kprc-sheet-backdrop${open ? " is-open" : ""}`}
      />

      <div
        ref={sheetRef}
        id="kprc-sheet"
        role="dialog"
        aria-label="منوی ناوبری"
        inert={!open}
        className={`kprc-sheet${open ? " is-open" : ""}`}
      >
        <nav aria-label="منوی اصلی" className="kprc-sheet-nav">
          {nav.map((item, idx) => {
            const active = isActive(item.href);
            if (!item.children?.length) {
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={closeSheet}
                  className="kprc-sheet-link"
                >
                  <span>{item.title}</span>
                  <Icon name="chevronLeft" className="kprc-sheet-arrow" />
                </Link>
              );
            }
            const hasActiveChild = item.children.some((c) => isActive(c.href));
            const isOpen = expanded[item.title] ?? hasActiveChild;
            const submenuId = `kprc-submenu-${idx}`;
            return (
              <div className="kprc-sheet-group" key={item.title}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={submenuId}
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [item.title]: !isOpen }))
                  }
                  className={`kprc-sheet-toggle${hasActiveChild ? " is-current" : ""}`}
                >
                  <span>{item.title}</span>
                  <Icon name="chevronDown" className="kprc-sheet-chevron" />
                </button>
                <div id={submenuId} hidden={!isOpen} className="kprc-sheet-sub">
                  {item.children.map((child) => (
                    <Link
                      key={child.title}
                      href={child.href}
                      aria-current={isActive(child.href) ? "page" : undefined}
                      onClick={closeSheet}
                    >
                      {child.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
