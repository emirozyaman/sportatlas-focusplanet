"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getTotalScore } from "@/lib/planet";
import { isUnlocked, parseLookChoice } from "@/lib/planet-look";

export type LookFormState = { ok?: boolean; message?: string } | undefined;

// Gezegenin dokusunu ya da halkasını değiştirir. Gelen değer: "doku:okyanus" veya "halka:ince".
// Kilit, tarayıcının söylediğine değil, sunucunun hesapladığı toplam puana göre kontrol edilir.
export async function savePlanetLook(_prev: LookFormState, formData: FormData): Promise<LookFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  const choice = parseLookChoice(formData.get("secim"));
  if (!choice) return { ok: false, message: "Geçersiz seçim. Lütfen listeden bir seçenek seç." };

  const total = await getTotalScore(user.id);
  if (!isUnlocked(choice.item, total)) {
    return { ok: false, message: `"${choice.item.label}" henüz kilitli. ${choice.item.unlockAt} puana ulaşınca açılır.` };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: choice.kind === "doku" ? { planetSkin: choice.item.id } : { planetRing: choice.item.id },
  });

  // Gezegen görünen her sayfa yenilensin
  revalidatePath("/gezegen");
  revalidatePath("/panel");
  return { ok: true, message: `${choice.item.label} seçildi.` };
}
