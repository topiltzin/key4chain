import { ActionForm } from "@/components/action-form";
import { saveArtisan } from "@/features/admin/artisan-actions";
import { artisanFields } from "@/features/admin/artisan-fields";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";

export default async function NewArtisan() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{text.newArtisan}</h1>
      <ActionForm action={saveArtisan} fields={artisanFields()} submit={text.save} />
    </div>
  );
}
