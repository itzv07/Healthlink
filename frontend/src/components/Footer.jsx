import React from "react";

export default function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white mt-24" data-testid="site-footer">
      <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-3 gap-6 items-center">
        <div>
          <div className="font-display text-lg font-semibold">TeleHealth</div>
          <p className="text-sm text-gray-500 mt-1">Your complete digital healthcare companion.</p>
        </div>
        <div className="text-sm text-gray-500 text-center">
          © {new Date().getFullYear()} TeleHealth Platform. All rights reserved.
        </div>
        <div className="text-sm text-gray-700 md:text-right">
          <span className="overline">Built By</span>
          <div className="font-display text-base font-semibold mt-1">Erla Venkatesh</div>
        </div>
      </div>
    </footer>
  );
}
