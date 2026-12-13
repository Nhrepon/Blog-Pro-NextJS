import type { ReactNode } from "react";
export const PageHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="font-serif text-2xl font-semibold sm:text-3xl">{title}</h1>{children}</div>
);
export const Panel = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-xl border border-line bg-surface ${className}`}>{children}</div>
);
export const Th = ({ children }: { children?: ReactNode }) => <th className="px-4 py-2 text-left text-xs font-medium text-muted">{children}</th>;
export const Td = ({ children, className = "" }: { children?: ReactNode; className?: string }) => <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;
export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <Panel className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b border-line"><tr>{head.map((h) => <Th key={h}>{h}</Th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></Panel>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-xl border border-dashed border-line p-10 text-center text-muted">{children}</p>;
