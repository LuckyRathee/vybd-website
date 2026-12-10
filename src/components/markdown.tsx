import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders staff-written Markdown. Raw HTML is ignored (react-markdown's
 * default), so nothing typed in the admin can run scripts on the shop.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-vybd space-y-4 text-base leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => <h2 className="pt-4 font-display text-3xl uppercase">{children}</h2>,
          h3: ({ children }) => <h3 className="pt-2 font-display text-2xl uppercase">{children}</h3>,
          a: ({ href, children }) => {
            const external = !!href && /^https?:\/\//.test(href) && !href.startsWith("https://vybd.shop");
            return (
              <a
                href={href}
                className="font-bold text-red underline underline-offset-2"
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {children}
              </a>
            );
          },
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-6">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-6">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-[4px] border-red pl-4 font-bold italic">{children}</blockquote>
          ),
          img: ({ src, alt }) =>
            typeof src === "string" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={alt ?? ""} loading="lazy" className="w-full rounded-2xl border-[3px] border-ink" />
            ) : null,
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm [&_td]:border-b [&_td]:border-ink/15 [&_td]:py-2 [&_th]:border-b-2 [&_th]:border-ink [&_th]:py-2">
                {children}
              </table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
