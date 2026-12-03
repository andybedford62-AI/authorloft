import { describe, it, expect } from "vitest";
import { firstNameOf, hasFirstNameToken, personalize } from "@/lib/newsletter-personalize";

describe("firstNameOf", () => {
  it("takes the first word", () => {
    expect(firstNameOf("Jane Smith")).toBe("Jane");
    expect(firstNameOf("  Ana  ")).toBe("Ana");
  });
  it("blank, missing or email-like names give empty", () => {
    expect(firstNameOf(null)).toBe("");
    expect(firstNameOf("   ")).toBe("");
    expect(firstNameOf("jane@example.com")).toBe("");
  });
});

describe("personalize", () => {
  it("replaces the token with the first name, any case or spacing", () => {
    expect(personalize("Hi {{firstName}},", "Jane Smith", "text")).toBe("Hi Jane,");
    expect(personalize("Hi {{ FIRSTNAME }} and {{first name}}", "Jane", "text")).toBe("Hi Jane and Jane");
  });
  it("uses 'there' when the name is blank", () => {
    expect(personalize("Hi {{firstName}},", "", "text")).toBe("Hi there,");
  });
  it("uses the author's own fallback", () => {
    expect(personalize("Dear {{firstName|Reader}}", null, "text")).toBe("Dear Reader");
    expect(personalize("Dear {{firstName | dear reader}}", "Tom", "text")).toBe("Dear Tom");
    expect(personalize("{{firstName|}}Welcome", null, "text")).toBe("Welcome");
  });
  it("escapes the name in HTML", () => {
    expect(personalize("<p>Hi {{firstName}}</p>", "<script>x</script>", "html")).toBe("<p>Hi &lt;script&gt;x&lt;/script&gt;</p>");
  });
  it("leaves text without the token unchanged", () => {
    expect(personalize("<p>Hello</p>", "Jane", "html")).toBe("<p>Hello</p>");
    expect(hasFirstNameToken("Hello")).toBe(false);
    expect(hasFirstNameToken("Hi {{firstName}}")).toBe(true);
  });
});
