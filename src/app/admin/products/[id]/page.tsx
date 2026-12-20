import { asc, eq } from "drizzle-orm";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { productImages, products } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { requireAdmin } from "@/features/admin/guard";
import { DeleteImageButton, ImageUploader } from "@/features/admin/image-uploader";
import { admin as text } from "@/features/admin/messages";
import { archiveProduct, publishProduct, saveProduct } from "@/features/admin/product-actions";
import { productFields } from "@/features/admin/product-fields";

async function Photos({ productId }: { productId: string }) {
  const images = await db()
    .select()
    .from(productImages)
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.position));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{text.photos}</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {images.map((image) => (
          <li key={image.id} className="flex flex-col gap-2">
            <div className="relative aspect-square overflow-hidden rounded-card bg-line">
              <Image
                src={image.key}
                alt={image.altText}
                fill
                sizes="240px"
                className="object-cover"
              />
            </div>
            <DeleteImageButton id={image.id} />
          </li>
        ))}
      </ul>
      <ImageUploader owner={{ type: "product", id: productId }} />
    </section>
  );
}

export default async function EditProduct({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [product] = await db().select().from(products).where(eq(products.id, id));
  if (!product) notFound();
  const hidden = [{ name: "id", label: "", type: "hidden" as const, value: id }];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">{product.name}</h1>
      <p>
        {text.status}: {product.status}
      </p>
      {product.status === "published" ? (
        <ActionForm
          action={archiveProduct}
          fields={hidden}
          submit={text.archive}
          variant="secondary"
        />
      ) : (
        <ActionForm action={publishProduct} fields={hidden} submit={text.publish} />
      )}
      <Photos productId={id} />
      <ActionForm action={saveProduct} fields={await productFields(product)} submit={text.save} />
    </div>
  );
}
