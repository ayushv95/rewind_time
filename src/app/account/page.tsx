import { Brand } from "@/components/brand";
import { Account } from "@/components/account";
export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <Brand />
      <main id="main-content" className="py-12">
        <h1 className="editorial mb-6 text-5xl">A place for your year.</h1>
        <p className="mb-8 leading-7 text-muted-foreground">
          An account is only needed to save private analyses. The synthetic demo
          is always open.
        </p>
        <Account />
      </main>
    </div>
  );
}
