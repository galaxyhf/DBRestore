import { describe, expect, it } from "vitest";
import { expectedRole, formatBytes, formatDuration } from "./utils";

describe("restore utilities", () => {
  it("deriva a role PostgreSQL obrigatória", () => { expect(expectedRole("123456_restore")).toBe("ALTERDATA_GROUP_123456_RESTORE"); });
  it("formata duração sem inventar percentual", () => { expect(formatDuration(3661)).toBe("01:01:01"); });
  it("formata tamanhos", () => { expect(formatBytes(1024)).toBe("1 KB"); });
});
