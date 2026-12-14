import { redirect } from "next/navigation";
import { Palette } from "lucide-react";
import { getTenantContext } from "@/lib/tenant";
import { getCompanySettings } from "@/lib/company-settings";
import { CompanyBrandingForm } from "@/components/company-branding-form";

export const metadata = {
  title: "Marca de la empresa"
};

export default async function CompanyBrandingPage() {
  const tenant = await getTenantContext();
  // El menú solo muestra este enlace a quien administra, pero la URL se puede
  // escribir a mano: el corte real va acá, no en el menú. La Server Action
  // vuelve a validar el rol por su cuenta, porque un formulario puede
  // enviarse sin pasar nunca por esta página.
  if (tenant.role !== "ADMIN" && tenant.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const settings = await getCompanySettings(tenant.companyId, tenant.companyName);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Palette className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Marca de la empresa</h1>
          <p className="text-sm text-muted-foreground">
            El nombre y los colores con los que tu equipo ve el sistema todos los días.
          </p>
        </div>
      </div>

      <CompanyBrandingForm
        companyName={settings.companyName}
        primaryColor={settings.primaryColor}
        secondaryColor={settings.secondaryColor}
        logoUrl={settings.logoUrl}
      />
    </div>
  );
}
