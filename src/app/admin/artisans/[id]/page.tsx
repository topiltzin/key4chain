import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { artisans } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { saveArtisan, withdrawConsent } from "@/features/admin/artisan-actions";
import { artisanFields } from "@/features/admin/artisan-fields";
import { requireAdmin } from "@/features/admin/guard";
import { ImageUploader } from "@/features/admin/image-uploader";
import { admin as text } from "@/features/admin/messages";
import { Portrait } from "@/features/artisans/maker-card";

export default async function EditArtisan({ params }: PageProps<"/admin/artisans/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [artisan] = await db().select().from(artisans).where(eq(artisans.id, id));
  if (!artisan) notFound();
  const withdrawn = artisan.consentWithdrawnAt !== null;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">{artisan.name}</h1>
      {withdrawn ? (
        <p>{text.withdrawnReadOnly}</p>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{text.photos}</h2>
            {artisan.photoKey && (
              <div className="w-40">
                <Portrait artisan={artisan} sizes="160px" />
              </div>
            )}
            <ImageUploader owner={{ type: "artisan", id }} />
          </section>
          <ActionForm action={saveArtisan} fields={artisanFields(artisan)} submit={text.save} />
        </>
      )}
      {/* Stays available while a photo is left over from a failed deletion. */}
      {(!withdrawn || artisan.photoKey) && (
        <section className="flex flex-col gap-3 border-t border-line pt-4">
          <h2 className="text-xl font-semibold">{text.withdraw}</h2>
          <p>{text.withdrawHelp}</p>
          <ActionForm
            action={withdrawConsent}
            fields={[
              { name: "id", label: "", type: "hidden", value: id },
              { name: "confirm", label: text.withdrawConfirm, type: "checkbox" },
            ]}
            submit={text.withdraw}
            variant="danger"
          />
        </section>
      )}
    </div>
  );
}
