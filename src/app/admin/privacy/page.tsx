import { ActionForm } from "@/components/action-form";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { eraseBuyerData, exportData } from "@/features/admin/privacy-actions";

export default async function AdminPrivacy() {
  await requireAdmin();
  const email = { name: "email", label: text.buyerEmail };
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">{text.privacy}</h1>
      <p>{text.privacyHelp}</p>
      <section className="flex flex-col gap-3 whitespace-pre-wrap break-all">
        <h2 className="text-xl font-semibold">{text.export}</h2>
        <ActionForm action={exportData} fields={[email]} submit={text.export} />
      </section>
      <section className="flex flex-col gap-3 border-t border-line pt-4">
        <h2 className="text-xl font-semibold">{text.erase}</h2>
        <ActionForm
          action={eraseBuyerData}
          fields={[email, { name: "confirm", label: text.confirmErase, type: "checkbox" }]}
          submit={text.erase}
          variant="danger"
        />
      </section>
    </div>
  );
}
