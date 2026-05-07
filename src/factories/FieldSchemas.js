// One entry per field type. Each describes its defaults, what's editable,
// and how it renders in the live preview vs. the generated embed.

export const FIELD_SCHEMAS = {
  text: {
    label: "Text input",
    defaults: {
      label: "Text field",
      name: "text_field",
      placeholder: "",
      helpText: "",
      required: false,
    },
    editable: ["label", "name", "placeholder", "helpText", "required"],
    render: ({ field, escape }) => `
      <input class="efb-input" type="text" placeholder="${escape(field.placeholder)}" disabled />`,
    toEmbed: ({ field, attr }) => `
      <input
        type="text"
        id=${attr("efb-" + field.name)}
        name=${attr(field.name)}
        placeholder=${attr(field.placeholder)}${field.required ? "\n        required" : ""}
      />`,
  },

  email: {
    label: "Email input",
    defaults: {
      label: "Email",
      name: "email",
      placeholder: "you@example.com",
      helpText: "",
      required: false,
    },
    editable: ["label", "name", "placeholder", "helpText", "required"],
    render: ({ field, escape }) => `
      <input class="efb-input" type="email" placeholder="${escape(field.placeholder)}" disabled />`,
    toEmbed: ({ field, attr }) => `
      <input
        type="email"
        id=${attr("efb-" + field.name)}
        name=${attr(field.name)}
        placeholder=${attr(field.placeholder)}${field.required ? "\n        required" : ""}
      />`,
  },

  select: {
    label: "Select dropdown",
    defaults: {
      label: "Choose one",
      name: "choice",
      helpText: "",
      required: false,
      options: [
        { label: "Option 1", value: "option_1" },
        { label: "Option 2", value: "option_2" },
      ],
    },
    editable: ["label", "name", "options", "helpText", "required"],
    render: ({ field, escape }) => {
      const options = (field.options || [])
        .map(
          (o) => `<option value="${escape(o.value)}">${escape(o.label)}</option>`
        )
        .join("");
      return `
      <select class="efb-select" disabled>
        <option value="" hidden>Select…</option>
        ${options}
      </select>`;
    },
    toEmbed: ({ field, escape, attr }) => {
      const options = (field.options || [])
        .map(
          (o) =>
            `        <option value=${attr(o.value)}>${escape(o.label)}</option>`
        )
        .join("\n");
      return `
      <select
        id=${attr("efb-" + field.name)}
        name=${attr(field.name)}${field.required ? "\n        required" : ""}
      >
${options}
      </select>`;
    },
  },

  checkbox: {
    label: "Checkbox",
    defaults: {
      label: "I agree to the terms",
      name: "agree",
      helpText: "",
      required: false,
    },
    editable: ["label", "name", "helpText", "required"],
    render: ({ field, escape }) => `
      <label class="efb-checkbox">
        <input type="checkbox" disabled />
        <span>${escape(field.label)}</span>
      </label>`,
    toEmbed: ({ field, escape, attr }) => `
      <label>
        <input
          type="checkbox"
          id=${attr("efb-" + field.name)}
          name=${attr(field.name)}
          value="1"${field.required ? "\n          required" : ""}
        />
        <span>${escape(field.label)}</span>
      </label>`,
  },

  textarea: {
    label: "Textarea",
    defaults: {
      label: "Message",
      name: "message",
      placeholder: "Type your message…",
      helpText: "",
      rows: 4,
      required: false,
    },
    editable: ["label", "name", "placeholder", "rows", "helpText", "required"],
    render: ({ field, escape }) => `
      <textarea class="efb-textarea" rows="${escape(field.rows ?? 4)}" placeholder="${escape(field.placeholder)}" disabled></textarea>`,
    toEmbed: ({ field, attr }) => `
      <textarea
        id=${attr("efb-" + field.name)}
        name=${attr(field.name)}
        rows=${attr(field.rows ?? 4)}
        placeholder=${attr(field.placeholder)}${field.required ? "\n        required" : ""}
      ></textarea>`,
  },
};

export const getSchema = (type) => FIELD_SCHEMAS[type];

export const listSchemas = () =>
  Object.entries(FIELD_SCHEMAS).map(([type, schema]) => ({
    type,
    label: schema.label,
  }));
