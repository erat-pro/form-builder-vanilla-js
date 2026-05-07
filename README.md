# Embed Form Builder

Small admin tool for assembling a form, previewing it, and copying out an
HTML embed snippet. Vanilla ES modules, no build step.

## Run

ES modules don't load over `file://`, so:

```bash
python3 -m http.server 5173
# or: npx serve .
```

Open the URL the server prints.

## Adding a field type

Add an entry in `src/factories/FieldSchemas.js` — defaults, an `editable`
list, and the two render functions. Sidebar, factory, modal editor, preview
and code generator all read from there, so that's the only place to touch.

## TODO

- proper validation rules per field type (regex, min/max for number)
- highlight the freshly added card (`selectedFieldId` is tracked but no
  renderer reads it yet)
- touch-friendly drag-and-drop (HTML5 DnD doesn't fire on touch)
