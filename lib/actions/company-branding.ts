"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";

export type BrandingFormState = { success: boolean; error?: string; message?: string };

const HEX = /^#[0-9A-Fa-f]{6}$/;

// Mismo criterio que el resto de las Server Actions del proyecto: el rol se
// valida ACÁ, en el servidor, nunca confiando en que el menú no haya mostrado
// el enlace. Quien no administre la empresa no puede cambiarle la marca
// aunque llegue a la URL a mano.
//
// La base además lo exige por su lado: la policy de company_settings usa
// can_manage_company(), así que un intento desde otro rol falla aunque esta
// validación desapareciera. Son dos capas a propósito, no una duplicada por
// descuido: esta da un mensaje entendible, la de la base garantiza que no
// haya camino alterno.
export async function updateCompanyBranding(
  _prev: BrandingFormState,
  formData: FormData
): Promise<BrandingFormState> {
  const tenant = await getTenantContext();
  if (tenant.role !== "ADMIN" && tenant.role !== "SUPER_ADMIN") {
    return { success: false, error: "Solo un administrador puede cambiar la marca de la empresa." };
  }

  const companyName = String(formData.get("companyName") || "").trim();
  const primaryColor = String(formData.get("primaryColor") || "").trim();
  const secondaryColor = String(formData.get("secondaryColor") || "").trim();
  const logoUrl = String(formData.get("logoUrl") || "").trim();
  const removeLogo = formData.get("removeLogo") === "1";

  if (companyName.length < 2 || companyName.length > 120) {
    return { success: false, error: "El nombre de la empresa debe tener entre 2 y 120 caracteres." };
  }
  // El check de la base (company_settings_primary_color_hex) rechazaría un
  // valor mal formado, pero con un error de Postgres que no le dice nada a
  // quien lo lee. Se valida acá para poder nombrar cuál de los dos colores
  // está mal.
  if (!HEX.test(primaryColor)) {
    return { success: false, error: "El color principal debe ser un código como #0f766e." };
  }
  if (!HEX.test(secondaryColor)) {
    return { success: false, error: "El color de acento debe ser un código como #f59e0b." };
  }

  const supabase = await createClient();

  const update: Record<string, string | null> = {
    company_name: companyName,
    primary_color: primaryColor,
    secondary_color: secondaryColor
  };
  // Tres casos distintos, y confundirlos borraría el logo sin que nadie lo
  // pidiera: se subió uno nuevo (logoUrl con valor), se pidió quitarlo
  // (removeLogo), o no se tocó el logo en este envío (no se incluye el campo).
  if (removeLogo) update.logo_url = null;
  else if (logoUrl) update.logo_url = logoUrl;

  const { error } = await supabase
    .from("company_settings")
    .update(update)
    .eq("company_id", tenant.companyId);

  if (error) {
    console.error("COMPANY_BRANDING_UPDATE_ERROR", error);
    return { success: false, error: "No se pudo guardar la marca. Intenta de nuevo." };
  }

  // El nombre y los colores viven en el encabezado y la barra lateral, que
  // los pinta AppShell para todas las páginas del panel: sin revalidar la
  // raíz del layout, el cambio recién se vería al recargar a mano.
  revalidatePath("/", "layout");

  return { success: true, message: "Marca actualizada." };
}
