"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { updateCompanyBranding, type BrandingFormState } from "@/lib/actions/company-branding";
import { brandStyle, resolveBrandColors } from "@/lib/branding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEFAULT_PRIMARY = "#0f766e";
const DEFAULT_SECONDARY = "#f59e0b";

type Props = {
  companyName: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
};

// Un par de combinaciones ya armadas. No son una limitación - el selector de
// color sigue libre -, son un atajo para quien no tiene un código de color a
// mano y solo quiere que el panel deje de verse genérico.
const PRESETS: Array<{ name: string; primary: string; secondary: string }> = [
  { name: "Teal", primary: "#0f766e", secondary: "#f59e0b" },
  { name: "Azul", primary: "#1d4ed8", secondary: "#38bdf8" },
  { name: "Rojo", primary: "#b91c1c", secondary: "#f59e0b" },
  { name: "Grafito", primary: "#334155", secondary: "#0ea5e9" },
  { name: "Verde", primary: "#15803d", secondary: "#facc15" }
];

export function CompanyBrandingForm({ companyName, primaryColor, secondaryColor, logoUrl }: Props) {
  const [name, setName] = useState(companyName);
  const [primary, setPrimary] = useState(primaryColor || DEFAULT_PRIMARY);
  const [secondary, setSecondary] = useState(secondaryColor || DEFAULT_SECONDARY);
  const [state, setState] = useState<BrandingFormState>({ success: false });
  const [isPending, setIsPending] = useState(false);

  // La vista previa se pinta con EXACTAMENTE la misma función que usa el
  // panel real (lib/branding.ts), no con un cálculo aparte: si fuera otro
  // camino, podría mostrar un resultado distinto del que se va a guardar.
  const previewVars = brandStyle(resolveBrandColors(primary, secondary));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsPending(true);
    setState({ success: false });
    const formData = new FormData(event.currentTarget);
    try {
      const result = await updateCompanyBranding({ success: false }, formData);
      setState(result);
    } catch {
      setState({ success: false, error: "No se pudo guardar. Verifica tu conexión e intenta de nuevo." });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {state.error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div className="rounded-md border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700">
          {state.message} Si no ves el cambio de inmediato, recarga la página.
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Nombre</CardTitle>
          <CardDescription>
            Es lo que se lee en el menú lateral, en los informes y en los correos que envía el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="companyName">Nombre de la empresa</Label>
          <Input
            id="companyName"
            name="companyName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            required
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Colores</CardTitle>
          <CardDescription>
            El principal pinta los botones y lo resaltado; el de acento, los detalles. Son los mismos que ya usan
            los informes en PDF y los correos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setPrimary(preset.primary);
                  setSecondary(preset.secondary);
                }}
                className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <span className="h-3.5 w-3.5 rounded-full border" style={{ backgroundColor: preset.primary }} />
                <span className="h-3.5 w-3.5 rounded-full border" style={{ backgroundColor: preset.secondary }} />
                {preset.name}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="primaryColor">Color principal</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primary}
                  onChange={(event) => setPrimary(event.target.value)}
                  className="h-10 w-14 shrink-0 cursor-pointer rounded-md border bg-background p-1"
                  aria-label="Elegir color principal"
                />
                <Input
                  id="primaryColor"
                  name="primaryColor"
                  value={primary}
                  onChange={(event) => setPrimary(event.target.value)}
                  pattern="#[0-9A-Fa-f]{6}"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="secondaryColor">Color de acento</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={secondary}
                  onChange={(event) => setSecondary(event.target.value)}
                  className="h-10 w-14 shrink-0 cursor-pointer rounded-md border bg-background p-1"
                  aria-label="Elegir color de acento"
                />
                <Input
                  id="secondaryColor"
                  name="secondaryColor"
                  value={secondary}
                  onChange={(event) => setSecondary(event.target.value)}
                  pattern="#[0-9A-Fa-f]{6}"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Así se va a ver</p>
            <div style={previewVars} className="rounded-lg border bg-background p-4">
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={name} className="h-10 w-10 rounded-md object-contain" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    <Building2 className="h-5 w-5" />
                  </div>
                )}
                <p className="truncate font-semibold">{name || "Nombre de la empresa"}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button type="button" size="sm">
                  Botón principal
                </Button>
                <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                  Acento
                </span>
                <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  Resaltado
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logo</CardTitle>
          <CardDescription>
            {logoUrl
              ? "Este es el logo que se muestra hoy en el menú y en los informes."
              : "Todavía no hay un logo configurado; mientras tanto se muestra un ícono con el color principal."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={name} className="h-14 w-auto max-w-[220px] object-contain" />
          ) : null}
          <p className="mt-3 text-xs text-muted-foreground">
            Cambiar el logo desde acá todavía no está disponible: los archivos del sistema están en espacios
            privados y un logo necesita poder verse sin permiso previo (sale en los informes y en los correos).
            Queda pendiente habilitarlo.
          </p>
        </CardContent>
      </Card>

      <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
