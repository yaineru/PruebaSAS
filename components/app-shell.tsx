import Link from "next/link";
import {
  BarChart3,
  Bell,
  Brush,
  Building2,
  CalendarDays,
  Clock,
  LogOut,
  Mail,
  Menu,
  Palette,
  Plug,
  ShieldCheck
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { brandRootCss, resolveBrandColors } from "@/lib/branding";
import { getCompanySettings, getVisibleModules } from "@/lib/company-settings";
import { Button } from "@/components/ui/button";
import { getTenantContext } from "@/lib/tenant";
import { NotificationBell } from "@/components/notification-bell";
import { OfflineProvider } from "@/components/offline-provider";
import { ConnectivityIndicator } from "@/components/connectivity-indicator";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const tenant = await getTenantContext();
  const settings = await getCompanySettings(tenant.companyId, tenant.companyName);
  const visibleModules = getVisibleModules(settings);
  // La etiqueta completa, recortada por CSS y no con slice(0, 8). El corte
  // fijo producía "Mantenim", "Novedade", "Document" - palabras partidas sin
  // puntos suspensivos, que se leen como errores y no como abreviaturas - y
  // además recortaba títulos que SÍ cabían. Las etiquetas las configura cada
  // empresa (company_settings.asset_label y compañía), así que no se pueden
  // precalcular abreviaturas cortas en lib/modules.ts: el único recorte
  // correcto es el que mide el navegador. `title` deja el nombre completo
  // disponible al mantener pulsado.
  const mobileItems = visibleModules.slice(0, 6).map((module) => ({
    href: module.href,
    label: module.title,
    icon: module.icon
  }));

  // Dentro del panel, la marca es la de LA EMPRESA, no la del producto.
  // "EmpresaOS" se queda donde corresponde - la portada, el ingreso, las
  // páginas legales, el pie de los correos -, que es lo que se ve antes de
  // saber a qué empresa pertenece quien mira. Acá adentro ya se sabe.
  //
  // Y por eso no se escribe "Progrúas" en el código: esta misma instalación
  // ya atiende a dos empresas, así que un nombre fijo le pondría la marca de
  // una encima de la otra. Es el mismo criterio que ya seguían los PDF (ver
  // DEFAULT_LOGO_PATH en lib/reports/generators.ts).
  const brandCss = brandRootCss(resolveBrandColors(settings.primaryColor, settings.secondaryColor));
  const companyName = settings.companyName;
  const logoUrl = settings.logoUrl;

  const BrandMark = ({ size }: { size: "sm" | "lg" }) => {
    const box = size === "lg" ? "h-10 w-10" : "h-7 w-7";
    if (logoUrl) {
      // object-contain y no object-cover: un logo recortado para llenar un
      // cuadrado deja de ser el logo de la empresa.
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={logoUrl} alt={companyName} className={`${box} shrink-0 rounded-md object-contain`} />;
    }
    return (
      <div className={`${box} flex shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground`}>
        <Building2 className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      </div>
    );
  };

  return (
    <OfflineProvider authUserId={tenant.authUserId} companyId={tenant.companyId}>
    {brandCss ? <style dangerouslySetInnerHTML={{ __html: brandCss }} /> : null}
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Menu className="h-5 w-5 shrink-0 text-muted-foreground" />
            <BrandMark size="sm" />
            <span className="truncate font-semibold">{companyName}</span>
          </div>
          <div className="flex items-center gap-1">
            <ConnectivityIndicator />
            <NotificationBell companyId={tenant.companyId} />
            <form action={signOut}>
              <Button size="icon" variant="ghost" aria-label="Cerrar sesión">
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-4 pb-3">
          <Link className="shrink-0 rounded-md border px-3 py-2 text-sm" href="/dashboard">
            Panel general
          </Link>
          {visibleModules.map((item) => (
            <Link className="shrink-0 rounded-md border px-3 py-2 text-sm" href={item.href} key={item.href}>
              {item.title}
            </Link>
          ))}
        </nav>
      </header>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 border-r bg-card lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b p-5">
            <Link href="/dashboard" className="flex items-center gap-3">
              <BrandMark size="lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold" title={companyName}>
                  {companyName}
                </p>
                <p className="truncate text-sm text-muted-foreground">{settings.assetLabel} y operación</p>
              </div>
            </Link>
            <div className="mt-3">
              <ConnectivityIndicator />
            </div>
          </div>
          <nav className="flex-1 space-y-1 p-3">
            <Link className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted" href="/dashboard">
              Panel general
            </Link>
            {visibleModules.map((item) => (
              <Link
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                href={item.href}
                key={item.href}
              >
                <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                {item.title}
              </Link>
            ))}
            {tenant.role === "ADMIN" ? (
              <>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/settings/marca"
                >
                  <Brush className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Marca de la empresa
                </Link>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/admin/report-templates"
                >
                  <Palette className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Plantillas de informes
                </Link>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/admin/report-schedules"
                >
                  <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Programación de informes
                </Link>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/settings/email"
                >
                  <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Correo (SMTP)
                </Link>
              </>
            ) : null}
            <Link
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/agenda"
            >
              <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
              Agenda
            </Link>
            <Link
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/notificaciones"
            >
              <Bell className="h-4 w-4 shrink-0 text-muted-foreground" />
              Notificaciones
            </Link>
            <Link
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/analytics"
            >
              <BarChart3 className="h-4 w-4 shrink-0 text-muted-foreground" />
              Analytics
            </Link>
            <Link
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/settings/integrations"
            >
              <Plug className="h-4 w-4 shrink-0 text-muted-foreground" />
              Integraciones
            </Link>
            {tenant.role === "SUPER_ADMIN" ? (
              <>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/super-admin/empresas"
                >
                  <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Empresas
                </Link>
                <Link
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  href="/super-admin/auditoria"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                  Auditoria
                </Link>
              </>
            ) : null}
          </nav>
          <div className="border-t p-3">
            <Link href="/perfil" className="mb-3 block rounded-md bg-muted p-3 text-sm hover:bg-muted/70">
              <p className="font-medium">{tenant.role}</p>
              <p className="text-muted-foreground">Mi perfil y contraseña</p>
            </Link>
            <form action={signOut}>
              <Button variant="outline" className="w-full">
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <main className="pb-20 lg:pb-0 lg:pl-72">
        <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t bg-background/95 px-2 py-2 backdrop-blur lg:hidden">
        {mobileItems.map((item) => (
          <Link
            className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            href={item.href}
            key={item.href}
            title={item.label}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="w-full truncate text-center">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
    </OfflineProvider>
  );
}
