import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { saveSettings } from "@/lib/actions";
import { getSettings } from "@/lib/queries";
import { SETTING_FIELDS } from "@/lib/settings";
import { PageHead, Panel } from "@/components/Dash";

export default async function Settings() {
  if ((await auth())!.user.role !== "admin") redirect("/dashboard");
  const s = await getSettings();
  const groups = [...new Set(SETTING_FIELDS.map((f) => f.group))];
  return (
    <>
      <PageHead title="Settings" />
      <form action={saveSettings} className="max-w-3xl space-y-6">
        {groups.map((g) => (
          <Panel key={g} className="space-y-4 p-5">
            <h2 className="font-serif text-xl font-semibold">{g}</h2>
            {SETTING_FIELDS.filter((f) => f.group === g).map((f) => (
              <label key={f.key} className="block text-sm font-medium">{f.label}
                {f.type === "textarea" ? <textarea name={f.key} rows={3} defaultValue={s[f.key]} className="field mt-1 font-normal" />
                  : f.type === "bool" ? <select name={f.key} defaultValue={s[f.key]} className="field mt-1 font-normal"><option value="yes">Yes</option><option value="no">No</option></select>
                  : <input name={f.key} defaultValue={s[f.key]} className="field mt-1 font-normal" />}
                {f.help && <span className="block text-xs font-normal text-muted">{f.help}</span>}
              </label>
            ))}
          </Panel>
        ))}
        <button className="btn">Save settings</button>
      </form>
    </>
  );
}
