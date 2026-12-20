import { ActionForm } from "@/components/action-form";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { saveProduct } from "@/features/admin/product-actions";
import { productFields } from "@/features/admin/product-fields";

export default async function NewProduct() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{text.newProduct}</h1>
      <ActionForm action={saveProduct} fields={await productFields()} submit={text.save} />
    </div>
  );
}
