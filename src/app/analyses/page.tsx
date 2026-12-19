import { Brand } from "@/components/brand";
import { SavedList } from "@/components/analysis/saved-list";
export default function SavedPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Brand />
      <main id="main-content" className="py-12">
        <h1 className="editorial mb-10 text-5xl">Your saved reflections.</h1>
        <SavedList />
      </main>
    </div>
  );
}
