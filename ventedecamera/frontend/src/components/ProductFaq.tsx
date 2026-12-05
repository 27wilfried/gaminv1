import type { FaqItem } from "@/lib/types";
import { PlusIcon } from "./Icons";

/** Accessible accordion built on <details>, no JavaScript needed. */
export default function ProductFaq({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((item, i) => (
        <details key={item.question} className="group border-b border-line" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] font-medium [&::-webkit-details-marker]:hidden">
            {item.question}
            <PlusIcon className="h-5 w-5 transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="max-w-2xl pb-6 leading-relaxed text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
