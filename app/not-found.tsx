import Link from "next/link";

/**
 * The original site's 404 page is the custom Nuxt error page (spotlight
 * background + gradient-border button), reproduced 1:1.
 */
export const metadata = { title: "صفحه مورد نظر یافت نشد | پتروپالایش کنگان" };

export default function NotFound() {
  return (
    <div className="antialiased bg-white dark:bg-black dark:text-white font-sans grid min-h-screen overflow-hidden place-content-center text-black">
      <div className="fixed left-0 right-0 spotlight z-10"></div>
      <div className="max-w-520px text-center z-20">
        <h1 className="font-medium mb-8 sm:text-10xl text-8xl">404</h1>
        <p className="font-light leading-tight mb-16 px-8 sm:px-0 sm:text-4xl text-xl">
          Sorry, the page you are looking for could not be found.
        </p>
        <div className="flex items-center justify-center w-full">
          <Link
            href="/"
            className="cursor-pointer gradient-border px-4 py-2 sm:px-6 sm:py-3 sm:text-xl text-md"
          >
            Go back home
          </Link>
        </div>
      </div>
    </div>
  );
}
