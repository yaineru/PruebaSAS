// Traducción de los colores que cada empresa configura (company_settings.
// primary_color / secondary_color, dos hex) al formato que consume el tema
// de la aplicación.
//
// app/globals.css define el tema como variables CSS en HSL SIN la función
// hsl() - `--primary: 166 77% 28%` - y tailwind.config.ts las envuelve con
// `hsl(var(--primary))`. Ese formato "suelto" es lo que permite que Tailwind
// les aplique opacidad (bg-primary/10). Por eso acá no se devuelve "#0f766e"
// ni "hsl(...)": se devuelve exactamente "166 77% 28%", que es lo único que
// esas variables aceptan.
//
// Ojo con un detalle que se descubrió al escribir las pruebas: el teal de
// globals.css (`166 77% 28%`) y el de company_settings (`#0f766e`, que es
// `175 77% 26%`) NO son el mismo color, ni el ámbar tampoco. Son dos valores
// por defecto que nunca se reconciliaron. Como los PDF y los correos ya usan
// el de company_settings, al aplicar estos colores a la interfaz el panel
// queda alineado con el resto - un corrimiento mínimo, y en la dirección
// correcta.

export type BrandColors = {
  primary: string;
  primaryForeground: string;
  accent: string;
  accentForeground: string;
};

const HEX = /^#([0-9A-Fa-f]{6})$/;

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const match = HEX.exec(hex.trim());
  if (!match) return null;
  const value = parseInt(match[1], 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

// Luminancia relativa segun WCAG. No es el promedio de R/G/B: el ojo humano
// percibe el verde mucho mas brillante que el azul, y un promedio simple
// daria "oscuro" a un amarillo que en pantalla es casi blanco.
function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function hexToHslTriple(hex: string): string | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;

  let hue = 0;
  let saturation = 0;
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return `${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
}

// Blanco o casi negro, el que se lea mejor ENCIMA de ese color. Sin esto, una
// empresa que eligiera un amarillo o un verde claro como color principal se
// quedaba con botones de texto blanco sobre fondo claro, ilegibles - y al ser
// su propio color elegido, nadie lo leeria como un error del programa.
//
// El umbral 0.45 (en vez del 0.5 "matematico") se inclina a favor del texto
// oscuro: sobre un color a medio camino, el negro sobre color conserva mas
// contraste que el blanco.
function readableForeground(hex: string): string {
  const rgb = parseHex(hex);
  if (!rgb) return "0 0% 100%";
  return relativeLuminance(rgb) > 0.45 ? "222 47% 11%" : "0 0% 100%";
}

// Devuelve null cuando la empresa no tiene colores validos configurados, para
// que quien llame deje el tema por defecto en paz en vez de escribir
// variables CSS invalidas (que el navegador descarta en silencio, dejando una
// interfaz a medio pintar).
export function resolveBrandColors(primaryHex?: string | null, accentHex?: string | null): BrandColors | null {
  const primary = primaryHex ? hexToHslTriple(primaryHex) : null;
  const accent = accentHex ? hexToHslTriple(accentHex) : null;
  if (!primary && !accent) return null;

  return {
    primary: primary ?? "166 77% 28%",
    primaryForeground: primaryHex && primary ? readableForeground(primaryHex) : "0 0% 100%",
    accent: accent ?? "31 92% 58%",
    accentForeground: accentHex && accent ? readableForeground(accentHex) : "24 45% 12%"
  };
}

// Las variables de la empresa, como estilo en linea. Sirve para una vista
// previa acotada (ver components/company-branding-form.tsx), donde lo que se
// quiere es justamente que NO afecte al resto de la pantalla.
//
// `--ring` (el halo de foco al navegar con teclado) acompaña al color
// principal a proposito: si se quedara con el teal por defecto, una empresa
// con marca roja veria un resalte verde al tabular por sus propios
// formularios.
export function brandStyle(colors: BrandColors | null): React.CSSProperties | undefined {
  if (!colors) return undefined;
  return {
    "--primary": colors.primary,
    "--primary-foreground": colors.primaryForeground,
    "--accent": colors.accent,
    "--accent-foreground": colors.accentForeground,
    "--ring": colors.primary
  } as React.CSSProperties;
}

// Las mismas variables pero sobre :root, para aplicarlas a TODO el panel.
//
// No alcanza con ponerlas como estilo en linea en el contenedor del panel,
// aunque las variables CSS se hereden: los menus desplegables y los dialogos
// de Radix (@radix-ui/react-select, por ejemplo) se dibujan en un portal
// colgado del <body>, FUERA de ese contenedor. Con el estilo en linea, la
// aplicacion tomaba el color de la empresa pero cada desplegable seguia
// mostrando el teal por defecto.
//
// Es seguro interpolarlo en un <style>: estos valores nunca son el texto que
// vino de la base. resolveBrandColors() ya descarto cualquier cosa que no
// fuera un hex de seis digitos y lo convirtio en numeros, asi que lo que sale
// de aca solo puede tener la forma "175 77% 26%".
export function brandRootCss(colors: BrandColors | null): string | null {
  if (!colors) return null;
  return `:root{--primary:${colors.primary};--primary-foreground:${colors.primaryForeground};--accent:${colors.accent};--accent-foreground:${colors.accentForeground};--ring:${colors.primary};}`;
}
