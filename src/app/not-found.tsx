import { ButtonLink, Sticker } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center md:py-28">
      <Sticker tone="red" rotate={-4}>
        404
      </Sticker>
      <h1 className="mt-6 font-display text-5xl leading-[0.9] tracking-[0.005em] uppercase md:text-7xl">
        Nothing here.
      </h1>
      <p className="mx-auto mt-4 max-w-sm font-medium">That page doesn&apos;t exist, or it has moved.</p>
      <div className="mt-8">
        <ButtonLink href="/shop">Shop hoodies →</ButtonLink>
      </div>
    </div>
  );
}
