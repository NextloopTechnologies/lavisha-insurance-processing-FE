"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/** A list's search box; reports the text half a second after typing stops. */
export default function ListSearch({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState(value);
  const latest = useRef(onSearch);
  latest.current = onSearch;

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => latest.current(text), 500);
    return () => clearTimeout(timer);
  }, [text, value]);

  return (
    <div className="relative">
      <Input
        aria-label="Search"
        placeholder="Search here"
        className="pl-10 w-[180px] md:w-56 bg-white rounded-4xl"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#3E79D6]" />
    </div>
  );
}
