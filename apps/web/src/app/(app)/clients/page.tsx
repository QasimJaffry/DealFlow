import { revalidatePath } from "next/cache";
import { demoClients } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

function avatarColor(name: string) {
  const variants = ["avatar-teal", "avatar-blue", "avatar-purple", "avatar-amber"];
  const idx = name.length % variants.length;
  return variants[idx];
}

function Initials({ name }: { name: string }) {
  return (
    <div className={`avatar-initials h-10 w-10 rounded-xl text-sm ${avatarColor(name)}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

async function createClient(formData: FormData) {
  "use server";
  const supabase = await getSupabaseServer();
  if (!supabase) return;
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  const ws = profile?.workspace_id as string | undefined;
  if (!ws) return;

  await supabase.from("clients").insert({
    workspace_id: ws,
    name,
    company: String(formData.get("company") ?? "") || null,
    email: String(formData.get("email") ?? "") || null,
    phone: String(formData.get("phone") ?? "") || null,
    created_by: user.id,
  });
  revalidatePath("/clients");
}

export default async function ClientsPage() {
  if (isOfflineDemo()) {
    return (
      <div className="page-stack">
        <PageHeader
          title="Clients"
          description="Contact context next to every deal."
        />
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-foreground">All clients</h2>
          <span className="text-xs text-muted">{demoClients.length} items</span>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {demoClients.map((c) => (
            <li key={c.id} className="surface-panel flex items-start gap-4 p-4">
              <Initials name={c.name} />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foreground">{c.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {[c.company, c.email, c.phone].filter(Boolean).join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  const ws = profile?.workspace_id as string | undefined;

  type ClientRow = {
    id: string;
    name: string;
    company: string | null;
    email: string | null;
  };

  const { data: clients } = ws
    ? await supabase
        .from("clients")
        .select("*")
        .eq("workspace_id", ws)
        .order("created_at", { ascending: false })
    : { data: [] as ClientRow[] };

  return (
    <div className="page-stack">
      <PageHeader
        title="Clients"
        description="Keep contact context next to every deal."
      />

      {!ws && (
        <p className="surface-panel p-4 text-sm text-muted">
          Create a workspace first via onboarding.
        </p>
      )}

      {ws && (
        <form
          action={createClient}
          className="surface-panel overflow-hidden"
        >
          <div className="panel-header">
            <h2 className="text-sm font-semibold text-foreground">New client</h2>
          </div>
          <div className="grid gap-4 p-6 md:grid-cols-2">
            <input type="hidden" name="workspace" value={ws} />
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Name *
              </label>
              <input name="name" required className="input-field" placeholder="Jane Doe" />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Company
              </label>
              <input name="company" className="input-field" />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Email
              </label>
              <input name="email" type="email" className="input-field" />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Phone
              </label>
              <input name="phone" className="input-field" />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" className="min-h-[44px]">Save client</Button>
            </div>
          </div>
        </form>
      )}
      <div className="panel-header">
        <h2 className="text-sm font-semibold text-foreground">All clients</h2>
        <span className="text-xs text-muted">{(clients ?? []).length} items</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(clients ?? []).length === 0 && ws && (
          <li className="surface-panel px-4 py-8 text-center text-sm text-muted sm:col-span-2 xl:col-span-3">
            No clients yet. Add your first contact above.
          </li>
        )}
        {(clients ?? []).map((c: ClientRow) => (
          <li
            key={c.id}
            className="surface-panel list-row-interactive flex items-start gap-4 p-4"
          >
            <Initials name={c.name} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground">{c.name}</p>
              <p className="mt-1 text-sm text-muted">
                {[c.company, c.email].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
