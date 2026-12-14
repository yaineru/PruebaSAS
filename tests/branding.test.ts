import { describe, expect, it } from "vitest";
import { brandRootCss, brandStyle, resolveBrandColors } from "@/lib/branding";

// Las variables de app/globals.css son HSL sin la funcion hsl()
// ("166 77% 28%"): es el formato que permite a Tailwind aplicarles opacidad
// (bg-primary/10). Devolver un hex o un "hsl(...)" completo rompe el tema
// entero en silencio, porque el navegador descarta la variable invalida.
describe("resolveBrandColors", () => {
  it("convierte #0f766e (el teal por defecto de company_settings) a su triple HSL", () => {
    expect(resolveBrandColors("#0f766e", "#f59e0b")?.primary).toBe("175 77% 26%");
  });

  it("convierte #f59e0b (el ambar por defecto de company_settings)", () => {
    expect(resolveBrandColors("#0f766e", "#f59e0b")?.accent).toBe("38 92% 50%");
  });

  it("un color oscuro lleva texto blanco encima", () => {
    expect(resolveBrandColors("#0f766e", null)?.primaryForeground).toBe("0 0% 100%");
  });

  // Sin esto, una empresa que eligiera un amarillo como color principal se
  // quedaba con botones de texto blanco sobre fondo claro, ilegibles.
  it("un color claro lleva texto oscuro encima", () => {
    expect(resolveBrandColors("#fde047", null)?.primaryForeground).toBe("222 47% 11%");
  });

  it("el blanco puro tambien lleva texto oscuro", () => {
    expect(resolveBrandColors("#ffffff", null)?.primaryForeground).toBe("222 47% 11%");
  });

  it("sin colores configurados no se toca el tema por defecto", () => {
    expect(resolveBrandColors(null, null)).toBeNull();
    expect(brandStyle(null)).toBeUndefined();
  });

  it("un hex invalido se ignora en vez de escribir una variable rota", () => {
    expect(resolveBrandColors("rojo", "#f59e0b")?.primary).toBe("166 77% 28%"); // cae al valor del tema
    expect(resolveBrandColors("#12345", null)).toBeNull();
  });

  it("el halo de foco acompana al color principal", () => {
    const style = brandStyle(resolveBrandColors("#b91c1c", null)) as Record<string, string>;
    expect(style["--ring"]).toBe(style["--primary"]);
  });

  it("un gris sin saturacion no inventa un tono", () => {
    expect(resolveBrandColors("#808080", null)?.primary).toBe("0 0% 50%");
  });
});

// Los menus desplegables de Radix se dibujan en un portal colgado del <body>,
// fuera del contenedor del panel. Por eso los colores de la empresa se
// aplican sobre :root y no como estilo en linea: si no, la aplicacion tomaba
// el color de la empresa pero cada desplegable seguia con el teal por defecto.
describe("brandRootCss", () => {
  it("escribe las variables sobre :root", () => {
    const css = brandRootCss(resolveBrandColors("#b91c1c", "#f59e0b"));
    expect(css).toContain(":root{");
    expect(css).toContain("--primary:0 74% 42%");
    expect(css).toContain("--ring:0 74% 42%");
  });

  it("sin colores validos no emite nada, para no pisar el tema por defecto", () => {
    expect(brandRootCss(null)).toBeNull();
  });

  // Este texto se interpola en un <style>. Lo que lo hace seguro no es
  // escapar, es que resolveBrandColors ya descarto todo lo que no fuera un
  // hex y lo convirtio en numeros: de aca no puede salir nada mas.
  it("no deja pasar texto crudo de la base al <style>", () => {
    const css = brandRootCss(resolveBrandColors("#0f766e;} body{display:none", "#f59e0b"));
    expect(css).not.toContain("display:none");
    expect(css).toMatch(/^:root\{(--[a-z-]+:[\d]+ [\d]+% [\d]+%;)+\}$/);
  });
});
