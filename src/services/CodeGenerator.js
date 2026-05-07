import { escapeHtml, attr } from "../utils/escape.js";
import { getSchema } from "../factories/FieldSchemas.js";

const INDENT = "  ";

const indent = (text, level) =>
  text
    .split("\n")
    .map((line) => (line.length ? INDENT.repeat(level) + line : line))
    .join("\n");

export class CodeGenerator {
  generate(fields) {
    if (!Array.isArray(fields) || fields.length === 0) return "";

    const rows = fields
      .map((field) => this.#renderField(field))
      .filter(Boolean)
      .join("\n");

    return [
      `<form class="efb-embedded-form" novalidate>`,
      indent(rows, 1),
      indent(
        `<button type="submit" class="efb-embedded-form__submit">Submit</button>`,
        1
      ),
      `</form>`,
    ].join("\n");
  }

  #renderField(field) {
    const schema = getSchema(field.type);
    if (!schema) return "";

    const control = schema
      .toEmbed({ field, escape: escapeHtml, attr })
      .replace(/^\n/, "")
      .replace(/^[ ]{6}/gm, "")
      .trimEnd();

    const help = field.helpText
      ? `\n${INDENT}<small class="efb-embedded-form__hint">${escapeHtml(field.helpText)}</small>`
      : "";

    if (field.type === "checkbox") {
      return [
        `<div class="efb-embedded-form__row efb-embedded-form__row--inline">`,
        indent(control, 1),
        help ? indent(help.trimStart(), 1) : "",
        `</div>`,
      ]
        .filter(Boolean)
        .join("\n");
    }

    const required = field.required
      ? ` <span class="efb-embedded-form__required" aria-hidden="true">*</span>`
      : "";
    const labelFor = `efb-${field.name}`;

    return [
      `<div class="efb-embedded-form__row">`,
      `${INDENT}<label class="efb-embedded-form__label" for=${attr(labelFor)}>${escapeHtml(field.label)}${required}</label>`,
      indent(control, 1),
      help ? indent(help.trimStart(), 1) : "",
      `</div>`,
    ]
      .filter(Boolean)
      .join("\n");
  }
}
