"use client";

import logoImg from "../agenticera logo without name.png";

export default function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <div className={`${className} overflow-hidden rounded relative flex items-center justify-center bg-black`}>
      <img 
        src={logoImg.src} 
        alt="AgenticEra Logo" 
        className={`${className} object-contain rounded`} 
      />
    </div>
  );
}
