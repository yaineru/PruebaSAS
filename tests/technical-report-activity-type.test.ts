import { describe, expect, it } from "vitest";
import { coerceEnumValue, ENUM_OPTIONS, getEnumLabel } from "@/lib/enums";

// Progrúas S.A.S. (golden tenant) pidió agregar montaje/realce de torre grúa
// y montaje/realce de malacate como "Tipo de actividad" seleccionable al
// crear un informe técnico ("Realce de malacate" se agregó en un segundo
// pase, después de que el primero solo cubriera 3 de las 4 actividades
// pedidas). Ese campo es texto libre guardado en report_metadata (jsonb) -
// nunca pasa por el enum nativo de Postgres `maintenance_type`
// (maintenance_records.type), así que vive en su PROPIO catálogo
// (`technicalReportActivityType`), separado de `maintenanceType` (el que sí
// está atado 1:1 al enum de la base de datos para el módulo de
// Mantenimientos). Este test existe para que un cambio futuro no termine
// agregando estas actividades al catálogo equivocado - eso rompería el
// módulo de Mantenimientos en producción, porque Postgres rechazaría
// cualquier valor fuera de su enum.
describe("técnicoReportActivityType (incorporación de montaje/realce para Progrúas)", () => {
  it("conserva los 4 tipos de mantenimiento existentes sin cambiar su significado", () => {
    for (const original of ENUM_OPTIONS.maintenanceType) {
      const match = ENUM_OPTIONS.technicalReportActivityType.find((o) => o.value === original.value);
      expect(match, `falta ${original.value} en technicalReportActivityType`).toBeDefined();
      expect(match?.label).toBe(original.label);
    }
  });

  it("agrega las 4 actividades nuevas solicitadas por Progrúas, sin tocar el catálogo de mantenimiento", () => {
    const nuevas = ["Realce de torre grúa", "Realce de malacate", "Montaje de malacate", "Montaje de torre grúa"];
    for (const label of nuevas) {
      expect(ENUM_OPTIONS.technicalReportActivityType.some((o) => o.label === label)).toBe(true);
      // El catálogo de mantenimiento (atado al enum real de Postgres) NO
      // debe conocer estos valores - si los tuviera, el módulo de
      // Mantenimientos los ofrecería como opción y el insert fallaría en
      // la base de datos.
      expect(ENUM_OPTIONS.maintenanceType.some((o) => o.label === label)).toBe(false);
    }
  });

  it("no hay valores duplicados dentro del nuevo catálogo", () => {
    const values = ENUM_OPTIONS.technicalReportActivityType.map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
  });

  it("coerceEnumValue y getEnumLabel resuelven las 4 actividades nuevas por valor, por label y por alias", () => {
    const cases: Array<{ value: string; label: string; alias: string }> = [
      { value: "TOWER_CRANE_RAISE", label: "Realce de torre grúa", alias: "realce torre grua" },
      { value: "WINCH_RAISE", label: "Realce de malacate", alias: "realce malacate" },
      { value: "WINCH_ASSEMBLY", label: "Montaje de malacate", alias: "montaje malacate" },
      { value: "TOWER_CRANE_ASSEMBLY", label: "Montaje de torre grúa", alias: "montaje torre grua" },
    ];
    for (const c of cases) {
      expect(coerceEnumValue("technicalReportActivityType", c.value)).toBe(c.value);
      expect(coerceEnumValue("technicalReportActivityType", c.label)).toBe(c.value);
      expect(coerceEnumValue("technicalReportActivityType", c.alias)).toBe(c.value);
      expect(getEnumLabel("technicalReportActivityType", c.value)).toBe(c.label);
    }
  });

  it("los 4 tipos de mantenimiento originales se siguen resolviendo igual que antes (sin romper autocompletado desde un mantenimiento asociado)", () => {
    for (const original of ENUM_OPTIONS.maintenanceType) {
      expect(getEnumLabel("technicalReportActivityType", original.value)).toBe(original.label);
    }
  });
});

// Segunda tanda: un informe de traslado no encajaba en ninguna opción y quien
// lo llenaba no tenía qué poner en "Tipo de actividad". Misma regla que la
// tanda anterior: van al catálogo de informes técnicos (texto libre en
// report_metadata), NUNCA al de mantenimientos, que está atado 1:1 al enum
// `maintenance_type` de Postgres y rechazaría estos valores en el insert.
describe("technicalReportActivityType (traslados)", () => {
  const traslados = [
    { value: "TOWER_CRANE_RELOCATION", label: "Traslado de torre grúa", alias: "traslado torre grua" },
    { value: "WINCH_RELOCATION", label: "Traslado de malacate", alias: "traslado malacate" },
    { value: "EQUIPMENT_RELOCATION", label: "Traslado de equipo", alias: "traslado" },
  ];

  it("ofrece los tres traslados como tipo de actividad", () => {
    for (const t of traslados) {
      expect(ENUM_OPTIONS.technicalReportActivityType.some((o) => o.value === t.value)).toBe(true);
    }
  });

  it("no toca el catálogo de mantenimiento", () => {
    for (const t of traslados) {
      expect(ENUM_OPTIONS.maintenanceType.some((o) => o.value === t.value)).toBe(false);
    }
  });

  it("se resuelven por valor, por label y por alias", () => {
    for (const t of traslados) {
      expect(coerceEnumValue("technicalReportActivityType", t.value)).toBe(t.value);
      expect(coerceEnumValue("technicalReportActivityType", t.label)).toBe(t.value);
      expect(coerceEnumValue("technicalReportActivityType", t.alias)).toBe(t.value);
      expect(getEnumLabel("technicalReportActivityType", t.value)).toBe(t.label);
    }
  });

  it("sigue sin haber valores duplicados tras agregarlos", () => {
    const values = ENUM_OPTIONS.technicalReportActivityType.map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
  });
});
