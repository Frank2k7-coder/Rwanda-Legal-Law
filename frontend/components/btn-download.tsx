// components/Btn.tsx
import React from "react";

interface BtnProps {
  url: string;
  label: string;
}

const Btn: React.FC<BtnProps> = ({ url, label }) => {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block px-4 py-2 rounded-lg bg-gradient-to-r from-[#621a2e] to-[#7b1f34] hover:from-[#6f1c31] hover:to-[#8d233d] text-white transition"
    >
      {label}
    </a>
  );
};

export default Btn;
